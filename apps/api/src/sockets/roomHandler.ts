import { Server, Socket } from "socket.io";
import * as Y from "yjs";
import { dataStore } from "../lib/dataStore";

export interface RoomParticipant {
  socketId: string;
  userId: string;
  fullName: string;
  role: string;
  avatarColor: string;
  cursor?: { lineNumber: number; column: number };
}

export interface ChatMessage {
  id: string;
  userId: string;
  fullName: string;
  role: string;
  text: string;
  timestamp: string;
}

interface RoomRuntimeState {
  doc: Y.Doc;
  participants: Map<string, RoomParticipant>;
  chat: ChatMessage[];
  language: string;
}

const roomStates = new Map<string, RoomRuntimeState>();
let ioInstance: Server | null = null;

async function getOrCreateRoomState(roomCode: string): Promise<RoomRuntimeState> {
  const code = roomCode.toUpperCase();
  const existing = roomStates.get(code);
  if (existing) return existing;

  const doc = new Y.Doc();
  const yText = doc.getText("code");
  let initialLanguage = "javascript";

  const room = await dataStore.getRoomByCode(code);
  if (room) {
    initialLanguage = room.language || "javascript";
    const starter = room.problem?.starterCode?.[initialLanguage] || room.problem?.starterCode?.javascript || "";
    if (starter) {
      yText.insert(0, starter);
    }
  }

  const state: RoomRuntimeState = {
    doc,
    participants: new Map(),
    chat: [],
    language: initialLanguage,
  };
  roomStates.set(code, state);
  return state;
}

export function getActiveRoomStats(): { activeSocketRooms: number; connectedUsers: number } {
  let connectedUsers = 0;
  let activeSocketRooms = 0;
  for (const state of roomStates.values()) {
    if (state.participants.size > 0) {
      activeSocketRooms++;
      connectedUsers += state.participants.size;
    }
  }
  return { activeSocketRooms, connectedUsers };
}

export function emitSubmissionUpdate(params: {
  roomCode?: string | null;
  submissionId: string;
  status: string;
  runtimeMs?: number | null;
  memoryKb?: number | null;
  queueLatencyMs?: number | null;
  passedCount?: number;
  totalCount?: number;
  testResults?: unknown;
  flaggedReason?: string | null;
}): void {
  if (!ioInstance) return;
  if (params.roomCode) {
    ioInstance.to(params.roomCode.toUpperCase()).emit("submission_status", params);
  }
  ioInstance.emit("global_submission_status", params);
}

export function setupSocketHandlers(io: Server): void {
  ioInstance = io;

  io.on("connection", (socket: Socket) => {
    let joinedRoomCode: string | null = null;

    socket.on(
      "join_room",
      async (payload: {
        roomCode: string;
        user: { userId: string; fullName: string; role: string; avatarColor?: string };
      }) => {
        const code = payload.roomCode.toUpperCase();
        joinedRoomCode = code;
        socket.join(code);

        const state = await getOrCreateRoomState(code);
        const participant: RoomParticipant = {
          socketId: socket.id,
          userId: payload.user.userId,
          fullName: payload.user.fullName,
          role: payload.user.role,
          avatarColor: payload.user.avatarColor || (payload.user.role === "INTERVIEWER" ? "#10B981" : "#6366F1"),
        };
        state.participants.set(socket.id, participant);

        // Send full Yjs state + current code + chat history + presence
        const stateUpdate = Y.encodeStateAsUpdate(state.doc);
        socket.emit("room_init", {
          roomCode: code,
          yjsState: Array.from(stateUpdate),
          code: state.doc.getText("code").toString(),
          language: state.language,
          chat: state.chat,
          participants: Array.from(state.participants.values()),
        });

        io.to(code).emit("room_presence", Array.from(state.participants.values()));
      }
    );

    socket.on("yjs_update", async (payload: { roomCode: string; update: number[] }) => {
      const code = payload.roomCode.toUpperCase();
      const state = await getOrCreateRoomState(code);
      try {
        const updateBytes = new Uint8Array(payload.update);
        Y.applyUpdate(state.doc, updateBytes);
        socket.to(code).emit("yjs_update", { update: payload.update });
      } catch (err) {
        console.warn("[Socket] Invalid Yjs update ignored:", err);
      }
    });

    socket.on("code_replace", async (payload: { roomCode: string; code: string }) => {
      const code = payload.roomCode.toUpperCase();
      const state = await getOrCreateRoomState(code);
      const yText = state.doc.getText("code");
      state.doc.transact(() => {
        yText.delete(0, yText.length);
        yText.insert(0, payload.code);
      });
      const update = Array.from(Y.encodeStateAsUpdate(state.doc));
      socket.to(code).emit("yjs_update", { update });
    });

    socket.on(
      "cursor_move",
      async (payload: { roomCode: string; lineNumber: number; column: number }) => {
        const code = payload.roomCode.toUpperCase();
        const state = roomStates.get(code);
        if (!state) return;
        const p = state.participants.get(socket.id);
        if (p) {
          p.cursor = { lineNumber: payload.lineNumber, column: payload.column };
          socket.to(code).emit("cursor_update", {
            socketId: socket.id,
            userId: p.userId,
            fullName: p.fullName,
            avatarColor: p.avatarColor,
            lineNumber: payload.lineNumber,
            column: payload.column,
          });
        }
      }
    );

    socket.on("language_change", async (payload: { roomCode: string; language: string; starterCode?: string }) => {
      const code = payload.roomCode.toUpperCase();
      const state = await getOrCreateRoomState(code);
      state.language = payload.language;
      if (payload.starterCode !== undefined) {
        const yText = state.doc.getText("code");
        state.doc.transact(() => {
          yText.delete(0, yText.length);
          yText.insert(0, payload.starterCode!);
        });
      }
      await dataStore.updateRoom(code, { language: payload.language });
      io.to(code).emit("language_changed", {
        language: payload.language,
        code: state.doc.getText("code").toString(),
      });
    });

    socket.on("chat_message", async (payload: { roomCode: string; user: { userId: string; fullName: string; role: string }; text: string }) => {
      const code = payload.roomCode.toUpperCase();
      const state = await getOrCreateRoomState(code);
      const msg: ChatMessage = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: payload.user.userId,
        fullName: payload.user.fullName,
        role: payload.user.role,
        text: payload.text.trim(),
        timestamp: new Date().toISOString(),
      };
      if (!msg.text) return;
      state.chat.push(msg);
      if (state.chat.length > 100) state.chat.shift();
      io.to(code).emit("chat_message", msg);
    });

    socket.on("code_annotation", (payload: { roomCode: string; line: number; comment: string; author: string }) => {
      const code = payload.roomCode.toUpperCase();
      io.to(code).emit("code_annotation", payload);
    });

    socket.on("disconnect", () => {
      if (joinedRoomCode) {
        const state = roomStates.get(joinedRoomCode);
        if (state) {
          state.participants.delete(socket.id);
          io.to(joinedRoomCode).emit("room_presence", Array.from(state.participants.values()));
        }
      }
    });
  });
}
