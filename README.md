# PeerCode Arena & AI Mock Interview Hub

A real-time collaborative coding platform, asynchronous execution engine, and structured Gemini AI interview evaluator built as a full-stack TypeScript monorepo.

## System Architecture

```mermaid
flowchart LR
  C1["Client A (Candidate) - Next.js + Monaco + Yjs"] <-->|WebSocket CRDT + Cursors| WS["Socket.io + Yjs Server"]
  C2["Client B (Interviewer) - Next.js + Monaco + Yjs"] <-->|WebSocket CRDT + Cursors| WS
  C1 -->|REST + JWT| API["Node.js + Express API (RBAC)"]
  C2 -->|REST + JWT| API
  API -->|Prisma ORM / RLS| DB[("PostgreSQL 16")]
  API -->|Enqueue Job| Q["Redis + BullMQ Queue"]
  Q -->|Async Worker| EXEC["Sandboxed Runner / Judge0 CE"]
  EXEC -->|QUEUED -> RUNNING -> VERDICT| WS
  API -->|Structured JSON Schema| AI["Google Gemini AI Evaluator"]
```

```text
[ Client A (Candidate) ] <---> [ WebSocket Server (Socket.io + Yjs) ] <---> [ Client B (Interviewer) ]
           |                                     ^
           v (REST / JWT + RBAC)                 | (Live Verdicts)
[ Node.js / Express API ] ----------------> [ PostgreSQL (Prisma / RLS) ]
           |
           +---> [ Redis Queue (BullMQ) ] ---> [ Sandboxed Code Runner / Judge0 ]
           |
           +---> [ Gemini AI Evaluator ] ---> [ Structured JSON Scorecard ]
```

## Core Engineering Capabilities

- **Stateful Real-Time Collaboration**: Conflict-free Yjs CRDT synchronization over Socket.io (`apps/api/src/sockets/roomHandler.ts`) paired with `@monaco-editor/react`, live presence badges, remote cursor coordinates, language sync, and room chat.
- **Asynchronous Execution Pipeline**: Submissions (`POST /api/submissions`) enqueue into BullMQ + Redis (with an automatic in-process async runner fallback if `REDIS_URL` is omitted), transitioning live through `QUEUED -> RUNNING -> ACCEPTED / WRONG_ANSWER / TLE / ERROR`.
- **Structured AI Mock Interview Evaluator**: Evaluates code, problem statement, and candidate explanation via Google Gemini (`responseMimeType: "application/json"`)—plus a deterministic complexity analyzer fallback—producing Big-O complexity, readability score, missed edge cases, optimization tips, and 2 follow-up questions.
- **Strict RBAC & PostgreSQL RLS**:
  - **Candidate (`/dashboard/candidate`)**: Problem library with filters, Recharts topic-mastery radar chart, submission history, live 1v1 rooms, and AI scorecards.
  - **Interviewer (`/dashboard/interviewer`)**: Custom problem builder (visible + hidden test cases), room scheduler, live annotations, and structured hiring rubrics.
  - **Admin (`/dashboard/admin`)**: Queue latency Recharts telemetry, worker health, similarity flag alerts, and global problem bank CRUD.

## Monorepo Structure

```text
peercode-arena/
├── apps/
│   ├── web/                  # Next.js App Router + Tailwind + Monaco + Recharts
│   └── api/                  # Express + Socket.io + Yjs + BullMQ + Prisma
│       └── prisma/           # schema.prisma, rls.sql, seed.ts
├── docker-compose.yml        # PostgreSQL 16 (with RLS init) + Redis 7
├── .env.example
└── package.json
```

## Quick Start (Zero-Config Demo Mode)

The API automatically uses a seeded in-memory data store and in-process async execution queue if `DATABASE_URL` and `REDIS_URL` are not configured, so you can run everything immediately:

```bash
# 1. Install workspace dependencies
npm install

# 2. Generate Prisma Client
npm run prisma:generate

# 3. Start API (port 4000) & Web (port 3000) concurrently
npm run dev
```

Open `http://localhost:3000/login` and click **Try as Candidate**, **Try as Interviewer**, or **Try as Admin** for instant One-Click Demo access.

## Full Production Stack (Docker PostgreSQL + Redis + Gemini)

```bash
# 1. Copy environment template and add your GEMINI_API_KEY / DATABASE_URL / REDIS_URL
cp .env.example .env

# 2. Start PostgreSQL 16 & Redis 7
docker compose up -d

# 3. Push schema & seed 3 demo users + 8 DSA/SQL problems
npm run prisma:migrate
npm run seed

# 4. Run typechecks, production build, or dev servers
npm run typecheck
npm run build
npm run dev
```
