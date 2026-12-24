import { Queue, Worker } from "bullmq";
import IORedis from "ioredis";
import { env } from "../config/env";
import { processExecutionJob, SubmissionJobPayload } from "./executionWorker";

let queueMode: "bullmq-redis" | "in-process-fallback" = "in-process-fallback";
let bullQueue: Queue<SubmissionJobPayload> | null = null;
let bullWorker: Worker<SubmissionJobPayload> | null = null;
let redisConn: IORedis | null = null;

// Track in-process queue depth & health
const inProcessQueue: SubmissionJobPayload[] = [];
let activeInProcessJobs = 0;
let processedJobsCount = 0;

async function drainInProcessQueue(): Promise<void> {
  if (activeInProcessJobs >= 2 || inProcessQueue.length === 0) return;
  const next = inProcessQueue.shift();
  if (!next) return;
  activeInProcessJobs++;
  try {
    await processExecutionJob(next);
    processedJobsCount++;
  } catch (err) {
    console.error("[Queue Fallback] Job execution error:", err);
  } finally {
    activeInProcessJobs--;
    void drainInProcessQueue();
  }
}

export async function initSubmissionQueue(): Promise<void> {
  if (!env.REDIS_URL) {
    queueMode = "in-process-fallback";
    console.log("[Queue] REDIS_URL not configured — running automatic in-process async execution queue.");
    return;
  }

  try {
    redisConn = new IORedis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      connectTimeout: 3000,
      lazyConnect: true,
    });
    await redisConn.connect();
    await redisConn.ping();

    bullQueue = new Queue<SubmissionJobPayload>("code-submissions", {
      connection: redisConn as unknown as any,
    });

    bullWorker = new Worker<SubmissionJobPayload>(
      "code-submissions",
      async (job) => {
        await processExecutionJob(job.data);
        processedJobsCount++;
      },
      {
        connection: redisConn as unknown as any,
        concurrency: 4,
      }
    );

    queueMode = "bullmq-redis";
    console.log("[Queue] BullMQ + Redis worker connected and ready.");
  } catch (err) {
    console.warn("[Queue] Redis unreachable — falling back to automatic in-process async queue.", err);
    if (redisConn) {
      redisConn.disconnect();
      redisConn = null;
    }
    queueMode = "in-process-fallback";
  }
}

export async function enqueueSubmission(payload: SubmissionJobPayload): Promise<void> {
  if (queueMode === "bullmq-redis" && bullQueue) {
    await bullQueue.add("execute-code", payload, {
      removeOnComplete: 100,
      removeOnFail: 50,
    });
    return;
  }

  inProcessQueue.push(payload);
  setImmediate(() => {
    void drainInProcessQueue();
  });
}

export async function getQueueHealth(): Promise<{
  mode: "bullmq-redis" | "in-process-fallback";
  waiting: number;
  active: number;
  completed: number;
  workerStatus: "ONLINE" | "DEGRADED";
}> {
  if (queueMode === "bullmq-redis" && bullQueue) {
    try {
      const counts = await bullQueue.getJobCounts("waiting", "active", "completed");
      return {
        mode: "bullmq-redis",
        waiting: counts.waiting ?? 0,
        active: counts.active ?? 0,
        completed: counts.completed ?? processedJobsCount,
        workerStatus: bullWorker ? "ONLINE" : "DEGRADED",
      };
    } catch {
      return {
        mode: "bullmq-redis",
        waiting: 0,
        active: 0,
        completed: processedJobsCount,
        workerStatus: "DEGRADED",
      };
    }
  }

  return {
    mode: "in-process-fallback",
    waiting: inProcessQueue.length,
    active: activeInProcessJobs,
    completed: processedJobsCount,
    workerStatus: "ONLINE",
  };
}
