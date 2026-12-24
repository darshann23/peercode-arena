<div align="center">

# PeerCode Arena

**CODE. COLLABORATE. EVALUATE.**

*Real-time CRDT collaborative coding platform, async BullMQ execution engine & structured Google Gemini AI mock interview evaluator built as a full-stack TypeScript monorepo.*

[![CI](https://github.com/darshann23/peercode-arena/actions/workflows/ci.yml/badge.svg)](https://github.com/darshann23/peercode-arena/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-09090b?style=flat&labelColor=09090b&color=ffffff)](./LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-09090b?style=flat&labelColor=09090b&color=ffffff)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-App_Router-09090b?style=flat&labelColor=09090b&color=ffffff)](https://nextjs.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-09090b?style=flat&labelColor=09090b&color=ffffff)](https://www.postgresql.org/)
[![Redis](https://img.shields.io/badge/Redis-BullMQ-09090b?style=flat&labelColor=09090b&color=ffffff)](https://docs.bullmq.io/)
[![Tests](https://img.shields.io/badge/Tests-8_Passing-09090b?style=flat&labelColor=09090b&color=ffffff)](./apps/api/tests/core.test.ts)

</div>

---

## Visual Demo Gallery

> *High-contrast dark UI showcase mockups representing the PeerCode Arena monorepo across authentication, real-time CRDT coding, AI evaluation, and admin telemetry.*

### 1. Landing Page & One-Click Role Demo Launcher
![PeerCode Arena Landing Page Mockup](./docs/screenshots/hero-landing.png)

### 2. Live Collaborative Coding Room (`/room/[roomCode]`)
![PeerCode Arena Live Coding Room Mockup](./docs/screenshots/live-coding-room.png)

### 3. Candidate Dashboard, Topic Radar & Structured AI Scorecard
![PeerCode Arena AI Scorecard Mockup](./docs/screenshots/candidate-ai-scorecard.png)

### 4. Admin BullMQ Telemetry & Structured Hiring Rubric Console
![PeerCode Arena Admin Telemetry Mockup](./docs/screenshots/admin-telemetry.png)

---

## The Problem PeerCode Arena Solves

Preparing for and running technical coding interviews typically splits across disconnected tools:
- **Clunky code sharing:** Plain video calls and paste-bins lack conflict-free collaborative editing, language sync, and remote cursor awareness.
- **Blocking code evaluation:** Running submissions synchronously freezes request handlers and lacks realistic queue telemetry (`QUEUED → RUNNING → VERDICT`).
- **Unstructured feedback:** Mock interviews rarely return standardized rubrics covering time/space complexity, missed edge cases, and targeted follow-up questions.
- **Missing role separation:** Candidates, interviewers, and platform admins each need dedicated workflows and strict access control.

**PeerCode Arena** unifies real-time Yjs collaboration, asynchronous execution queues, structured AI evaluation, and RBAC dashboards inside one TypeScript monorepo.

---

## Complete Feature Breakdown (A–Z)

| Feature | What It Does |
| :--- | :--- |
| **CRDT Live Coding Rooms** | Conflict-free **Yjs** synchronization over **Socket.io** (`apps/api/src/sockets/roomHandler.ts`) paired with **@monaco-editor/react**, live presence badges, remote cursor coordinates, language sync, and room chat. |
| **Async Execution Pipeline** | Submissions enqueue into **BullMQ + Redis** (with an automatic in-process async runner fallback when `REDIS_URL` is omitted), streaming live verdicts: `QUEUED → RUNNING → ACCEPTED / WRONG_ANSWER / TLE / ERROR`. Optional **Judge0 CE** integration included. |
| **Structured Gemini AI Evaluator** | Evaluates source code, problem statement, and candidate explanation via **Google Gemini** JSON schema output—plus a deterministic complexity-analysis fallback—returning Big-O complexity, readability score, missed edge cases, optimization tips, and follow-up questions. |
| **Candidate Dashboard** | Problem library with filters, **Recharts** topic-mastery radar chart (`TopicRadarChart.tsx`), submission history, live 1v1 coding rooms, and AI scorecards (`ScoreCard.tsx`). |
| **Interviewer Dashboard** | Custom problem builder (visible + hidden test cases), interview room scheduler, live room annotations, and structured hiring rubrics. |
| **Admin Dashboard** | Queue latency **Recharts** telemetry (`QueueLatencyChart.tsx`), worker health metrics, similarity flag alerts, and global problem bank management. |
| **RBAC & PostgreSQL RLS** | Role-based JWT authentication (`CANDIDATE`, `INTERVIEWER`, `ADMIN`) backed by **Prisma ORM** and PostgreSQL Row-Level Security policies (`apps/api/prisma/rls.sql`). |
| **Zero-Config Demo Mode** | Automatically runs with a seeded in-memory data store and in-process async queue when `DATABASE_URL` and `REDIS_URL` aren't set—plus one-click demo logins on `/login`. |

---

## System Architecture

```mermaid
flowchart LR
    C1["Candidate Browser (Next.js + Monaco + Yjs)"] <-->|WebSocket CRDT + Cursors| WS["Socket.io + Yjs Server"]
    C2["Interviewer Browser (Next.js + Monaco + Yjs)"] <-->|WebSocket CRDT + Cursors| WS
    C1 -->|REST + JWT| API["Express API (RBAC Middleware)"]
    C2 -->|REST + JWT| API
    API -->|Prisma ORM / RLS| DB["PostgreSQL 16"]
    API -->|Enqueue Job| Q["Redis 7 + BullMQ Queue"]
    Q -->|Async Worker| EXEC["Sandboxed Runner / Judge0 CE"]
    EXEC -->|Live Verdicts| WS
    API -->|Structured JSON| AI["Google Gemini AI Evaluator"]
```

---

## Database Schema

Mapped in [`apps/api/prisma/schema.prisma`](./apps/api/prisma/schema.prisma):

```mermaid
erDiagram
    USER ||--o{ PROBLEM : creates
    USER ||--o{ ROOM : participates
    USER ||--o{ SUBMISSION : submits
    USER ||--o{ RUBRIC : writes
    PROBLEM ||--o{ TEST_CASE : validates
    PROBLEM ||--o{ ROOM : hosts
    PROBLEM ||--o{ SUBMISSION : evaluates
    ROOM ||--o{ SUBMISSION : records
    ROOM ||--o{ RUBRIC : scores

    USER {
        uuid id PK
        string fullName
        string email UK
        enum role
        datetime createdAt
    }
    PROBLEM {
        uuid id PK
        string slug UK
        string title
        enum difficulty
        string_array topicTags
        json starterCode
    }
    TEST_CASE {
        uuid id PK
        uuid problemId FK
        string inputData
        string expectedOut
        bool isHidden
    }
    ROOM {
        uuid id PK
        string roomCode UK
        uuid problemId FK
        enum status
        string language
    }
    SUBMISSION {
        uuid id PK
        uuid userId FK
        uuid problemId FK
        enum status
        int runtimeMs
        json aiScorecard
    }
    RUBRIC {
        uuid id PK
        uuid roomId FK
        uuid interviewerId FK
        int problemSolving
        int codeQuality
        string recommendation
    }
```

---

## Project Structure

```text
peercode-arena/
├── .github/workflows/ci.yml              # CI: prisma generate → typecheck → build
├── apps/
│   ├── api/                              # Express + Socket.io + Yjs + BullMQ + Prisma API
│   │   ├── prisma/
│   │   │   ├── schema.prisma             # PostgreSQL relational schema
│   │   │   ├── rls.sql                   # Row-Level Security policies
│   │   │   └── seed.ts                   # Demo users & DSA/SQL problem bank
│   │   └── src/
│   │       ├── config/env.ts             # Typed environment configuration
│   │       ├── data/seedData.ts          # In-memory fallback dataset
│   │       ├── lib/dataStore.ts          # Dual Prisma / memory store
│   │       ├── middleware/               # jwtAuth.ts & requireRole.ts
│   │       ├── queue/                    # submissionQueue.ts & executionWorker.ts
│   │       ├── routes/                   # auth, problems, rooms, submissions, ai, rubrics, admin
│   │       ├── services/                 # geminiEvaluator.ts & judge0Client.ts
│   │       └── sockets/roomHandler.ts    # Yjs CRDT, cursors, presence & chat
│   └── web/                              # Next.js App Router + Tailwind + Monaco + Recharts
│       ├── app/
│       │   ├── (auth)/login & signup     # Auth screens with 1-click demo access
│       │   ├── dashboard/                # candidate/, interviewer/, admin/ consoles
│       │   └── room/[roomCode]/page.tsx  # Collaborative coding room
│       └── components/                   # CodeEditor, ScoreCard, CommandPalette, Charts
├── docker-compose.yml                    # PostgreSQL 16 (with RLS init) + Redis 7
├── .env.example                          # Environment variable template
├── LICENSE                               # MIT License
└── package.json                          # npm workspaces monorepo config
```

---

## API Reference

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Service status & active database mode (`seeded-memory` / `postgresql-prisma`). |
| `POST` | `/api/auth/register` | Create a new user account and issue a JWT. |
| `POST` | `/api/auth/login` | Authenticate email/password and return a JWT. |
| `POST` | `/api/auth/demo` | One-click demo sign-in (`CANDIDATE` / `INTERVIEWER` / `ADMIN`). |
| `GET` | `/api/auth/me` | Return current authenticated user profile. |
| `GET` | `/api/problems` | List coding problems with filter support. |
| `GET` | `/api/problems/:id` | Fetch single problem details and visible test cases. |
| `POST` | `/api/problems` | Create a new coding problem (interviewer/admin). |
| `DELETE` | `/api/problems/:id` | Delete a coding problem. |
| `GET` | `/api/rooms` | List interview/collaboration rooms. |
| `GET` | `/api/rooms/:roomCode` | Fetch room details by room code. |
| `POST` | `/api/rooms` | Create or schedule a new coding room. |
| `PATCH` | `/api/rooms/:roomCode` | Update room status, language, or notes. |
| `GET` | `/api/submissions` | List submission history. |
| `GET` | `/api/submissions/:id` | Get single submission verdict & test results. |
| `POST` | `/api/submissions` | Enqueue submission against problem test cases. |
| `POST` | `/api/submissions/custom` | Run code against custom stdin input. |
| `POST` | `/api/ai/evaluate` | Generate structured AI (or fallback rubric) interview scorecard. |
| `GET` | `/api/rubrics` | List interviewer hiring rubrics. |
| `POST` | `/api/rubrics` | Submit a structured hiring rubric for a room. |
| `GET` | `/api/admin/metrics` | Queue latency telemetry, worker health & flagged submissions. |

---

## Tech Stack

- **Frontend:** Next.js (App Router), React 18, TypeScript, Tailwind CSS, Monaco Editor, Recharts, Framer Motion, Socket.io Client, Yjs
- **Backend:** Node.js, Express 4, TypeScript, Socket.io, Yjs, Zod, JWT, bcryptjs
- **Queue & Execution:** BullMQ, Redis 7 (`ioredis`), Judge0 CE client (with in-process fallback)
- **Database:** PostgreSQL 16, Prisma ORM 5.22, Row-Level Security (`rls.sql`)
- **AI Integration:** Google Gemini API (`gemini-2.5-flash`) with deterministic fallback analyzer
- **DevOps & CI:** Docker Compose, GitHub Actions CI, npm Workspaces monorepo

---

## Getting Started

### Zero-Config Demo Mode
```bash
git clone https://github.com/darshann23/peercode-arena.git
cd peercode-arena
npm install
npm run prisma:generate
npm run dev
```

Open **`http://localhost:3000/login`** and click **Try as Candidate**, **Try as Interviewer**, or **Try as Admin**.

### Full Production Stack (PostgreSQL + Redis + Gemini)
```bash
cp .env.example .env
# Add GEMINI_API_KEY, JWT_SECRET, and optional JUDGE0 credentials to .env

docker compose up -d
npm run prisma:migrate
npm run seed
npm run typecheck
npm run build
npm run dev
```

### Security & Deployment Note
- Replace default `JWT_SECRET` and database credentials in `.env` before public deployment.
- `apps/web` is currently pinned to `next@13.5.6`; upgrade to **Node 20 LTS** and a patched `next@14.2.x` or `15.x` release prior to public hosting.

---

## Testing & Verification

```bash
npm test
```

Runs **8 automated unit tests** (`node:test` + `tsx`) covering JWT signing/verification, `jwtAuth` 401 guards, `requireRole` RBAC 401/403 checks, and the structured AI evaluator fallback scorecard.

## Future Extensions
- [ ] **E2E Room Tests:** Add Playwright tests covering real-time Yjs sync and BullMQ queue transitions.
- [ ] **Live Deployment:** Host `apps/web` on Vercel and `apps/api` + PostgreSQL + Redis on Railway/Render/Fly.io.
- [ ] **Visual Demo Gallery:** Add real screenshots of the Monaco CRDT room, AI scorecard, and admin telemetry dashboard.
- [ ] **WebRTC Audio/Video:** Add lightweight peer-to-peer voice/video directly inside interview rooms.

---

<div align="center">

Built by **[darshan patel](https://github.com/darshann23)** · MIT License

</div>
