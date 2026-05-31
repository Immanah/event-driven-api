# ⚡ Event-Driven RESTful API Backend

> **Node.js · Express · TypeScript · PostgreSQL**  
> Handles heavy asynchronous traffic and concurrent webhook delivery with a fully automated CI/CD pipeline via GitHub Actions. Tested with Jest and Mocha.

---

## 📌 Overview

A production-grade, event-driven RESTful API backend built with **Node.js**, **Express**, and **TypeScript**. The system integrates a **PostgreSQL relational database layer** optimised for high-throughput asynchronous operations and concurrent webhook fan-out. Integration bugs were systematically diagnosed and resolved through **Jest** (unit/integration) and **Mocha** (contract/spec) test suites, enforced by a **GitHub Actions CI pipeline** on every push and pull request.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                       HTTP Clients / Services                    │
└──────────────────────────────┬──────────────────────────────────┘
                               │ REST
                               ▼
┌─────────────────────────────────────────────────────────────────┐
│                      Express API Server                          │
│   Request Validation · Auth Middleware · Rate Limiting           │
│   Error Handling · Request Logging · Correlation IDs            │
└───────┬──────────────────────┬───────────────────────┬──────────┘
        │                      │                       │
        ▼                      ▼                       ▼
┌──────────────┐    ┌─────────────────┐    ┌───────────────────┐
│   Resource   │    │   Event Emitter │    │  Webhook Registry  │
│   Services   │───▶│   (Node.js      │───▶│  & Dispatcher     │
│  (Business   │    │   EventEmitter) │    │  (Concurrent fan- │
│    Logic)    │    │                 │    │   out via Promise  │
└──────┬───────┘    └─────────────────┘    │   .allSettled)    │
       │                                   └───────────────────┘
       ▼
┌─────────────────────────────────────────────────────────────────┐
│                  PostgreSQL (via pg Pool)                         │
│    Connection Pooling · Parameterised Queries · Transactions      │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **Runtime** | Node.js 20 LTS |
| **Language** | TypeScript 5 (strict mode) |
| **Framework** | Express 4 |
| **Database** | PostgreSQL 15 (via `pg` pool) |
| **Validation** | Zod |
| **Logging** | Pino |
| **Unit/Integration Tests** | Jest + Supertest |
| **Contract/Spec Tests** | Mocha + Chai |
| **CI/CD** | GitHub Actions |
| **Container** | Docker + Docker Compose |

---

## 📁 Project Structure

```
event-driven-api/
├── src/
│   ├── api/
│   │   ├── routes/         # Express route handlers
│   │   ├── middleware/      # Auth, errors, logging, rate-limit
│   │   └── validators/      # Zod request schemas
│   ├── config/             # Typed environment config loader
│   ├── events/             # EventEmitter bus + typed event defs
│   ├── services/           # Business logic & orchestration
│   ├── models/             # DB query functions (no ORM)
│   ├── webhooks/           # Dispatcher + retry engine
│   └── utils/              # Shared helpers
├── tests/
│   ├── unit/               # Jest — isolated service tests
│   ├── integration/        # Jest — DB + HTTP integration tests
│   ├── e2e/                # Mocha + Chai — API contract tests
│   └── fixtures/           # Shared test factories
├── infra/                  # Docker Compose + DB schema
├── scripts/                # Migration & seed helpers
├── docs/                   # API spec & ADRs
└── .github/workflows/      # CI pipeline
```

---

## 🚀 Getting Started

```bash
git clone https://github.com/YOUR_USERNAME/event-driven-api.git
cd event-driven-api

npm install
cp .env.example .env

docker-compose -f infra/docker-compose.yml up -d
npm run db:migrate
npm run db:seed
npm run dev
```

Server: `http://localhost:4000`

---

## 🧪 Testing

```bash
npm test                # All suites
npm run test:unit       # Jest unit tests
npm run test:integration # Jest + Supertest
npm run test:e2e        # Mocha + Chai contract tests
npm run test:coverage   # Full coverage report
```

| Suite | Tool | Purpose |
|---|---|---|
| Unit | Jest | Isolate services, utilities, event handlers |
| Integration | Jest + Supertest | Real DB + HTTP route tests |
| Contract | Mocha + Chai | API spec-style assertions |

---

## 🔄 Event System

Node.js `EventEmitter` as a lightweight in-process event bus. Business logic emits typed events; listeners handle async side-effects without blocking the request lifecycle.

```typescript
eventBus.emit('resource.created', { resourceId, actorId });

eventBus.on('resource.created', async (payload) => {
  await webhookDispatcher.dispatch('resource.created', payload);
});
```

---

## ⚙️ CI/CD Pipeline

GitHub Actions runs on every push and pull request to `main`/`develop`:

1. **Type-check** — `tsc --noEmit`
2. **Lint** — ESLint
3. **Unit tests** — Jest, no DB
4. **Integration tests** — Jest + Supertest vs live Postgres container
5. **Contract tests** — Mocha + Chai
6. **Coverage gate** — enforced threshold

---

## 📄 License

MIT — see [LICENSE](./LICENSE)
