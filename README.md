# All-Football — Real-Time European Soccer Analytics

[![CI](https://github.com/deepali04/All-Football/actions/workflows/ci.yml/badge.svg)](https://github.com/deepali04/All-Football/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?logo=redux&logoColor=white)
![Apollo Server](https://img.shields.io/badge/Apollo_Server-4-311C87?logo=apollographql&logoColor=white)
![Apache Kafka](https://img.shields.io/badge/Kafka_%2F_Redpanda-Streaming-231F20?logo=apachekafka&logoColor=white)

A full-stack, real-time European soccer analytics platform streaming live match telemetry across **24+ concurrent matches** over **Apache Kafka / Redpanda** and **GraphQL WebSocket Subscriptions (`graphql-ws`)** into a strictly typed **Vite + React 19 + Redux Toolkit** dashboard with **Light & Dark modes** and **sub-100ms end-to-end delivery**.

Runs out of the box with **zero paid API keys** by combining real live fixtures & 20-club league tables from the **ESPN Public Soccer API** (plus optional free **`football-data.org` v4** support) with an always-on **24-Match Live Simulator**.

---

## Interface Showcase

### Light Mode — European Match Center (Live Zero-Key ESPN Feed + Telemetry Strip)
![All-Football Light Mode European Match Center](docs/screenshots/live-center-light.png)

### Dark Mode — Live Hybrid Stream & Match Detail Drawer (SVG Momentum Chart + Head-to-Head Stats)
![All-Football Dark Mode Match Detail Drawer](docs/screenshots/match-drawer-dark.png)

### Light Mode — Live 20-Club Standings & Player Leaders (Real Club Crests + Qualification Zones)
![All-Football Standings and Player Leaders](docs/screenshots/standings-light.png)

---

## System Architecture

```mermaid
flowchart LR
    subgraph Ingestion["Multi-Provider Data Layer"]
        ESPN["ESPN Public Soccer API\n(Zero-Key Fixtures, Scores, Standings)"]
        FD["football-data.org v4\n(Optional Free Token)"]
        SIM["24-Match Live Simulator\n(Goals, xG, Shots, Cards, Momentum)"]
        COORD["ProviderCoordinator\n(Hybrid | Live API | Simulator)"]
        ESPN --> COORD
        FD --> COORD
        SIM --> COORD
    end

    subgraph Streaming["Event Streaming Pipeline"]
        BUS["Apache Kafka / Redpanda\nTopic: football.match.events\n(Fallback: InMemoryEventStream)"]
        METRICS["Rolling Latency Tracker\n(p50 / p95 / avg / events/sec)"]
        COORD --> BUS --> METRICS
    end

    subgraph Backend["Node.js 22 + TypeScript Server"]
        GQL["Apollo Server 4\nHTTP /graphql"]
        WS["graphql-ws Server\nWS /graphql Subscriptions"]
        REST["Express REST API\n/api/health, /api/metrics, /api/matches"]
        CACHE["Redis 7 Cache\n(In-Memory Fallback)"]
        DB["MongoDB 7 Persistence\n(In-Memory Fallback)"]
        METRICS --> WS
        GQL <--> CACHE
        GQL <--> DB
        REST <--> CACHE
    end

    subgraph Frontend["Vite 6 + React 19 + TypeScript Client"]
        APOLLO["Apollo Client\nHTTP + GraphQLWsLink Split Link"]
        REDUX["Redux Toolkit Store\n(O(1) Normalized Match Index +\nClient Latency Telemetry)"]
        UI["Editorial Light/Dark UI\n(Matchboard, Detail Drawer,\nStandings, Explorer, Predictions)"]
        WS <--> APOLLO
        GQL <--> APOLLO
        APOLLO --> REDUX --> UI
    end
```

Deep-dive technical specifications & Architecture Decision Records live in:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System design, latency budget, API contracts, and state architecture
- [docs/API_PROVIDERS.md](docs/API_PROVIDERS.md) — Free football API evaluation, caching TTLs, and circuit-breaker design
- [docs/ADR/](docs/ADR/) — Architecture Decision Records (`001` Data Providers, `002` Apollo 4 + Kafka Streaming, `003` Frontend Modernization)
- [docs/ROADMAP.md](docs/ROADMAP.md) — Milestone PR log (`v2.0 Modernization`)

---

## Verified Streaming Benchmarks

Reproducible locally via `npm run benchmark` ([`server/src/benchmark.ts`](server/src/benchmark.ts)), driving **240 live match update frames** across **24 concurrent European matches** through the event stream and a live `graphql-ws` WebSocket subscriber:

| Metric | Measured Result | Target SLA |
| --- | --- | --- |
| Concurrent Active Matches | **24 simulated + 30 live ESPN (54 total)** | `20+` |
| End-to-End WebSocket Delivery (`p50`) | **1.0 ms** | `< 100 ms` |
| End-to-End WebSocket Delivery (`p95`) | **1.0 ms** | `< 100 ms` |
| End-to-End WebSocket Delivery (`max`) | **6.0 ms** | `< 100 ms` |
| Broker Dispatch Latency (`p50` / `p95`) | **0.2 ms / 1.0 ms** | `< 25 ms` |
| Sustained Throughput | **353.4 events / sec** | — |
| Automated Test Suite (`Vitest`) | **11 / 11 passing** (server + client) | 100% green |

---

## Key Capabilities

- **Zero-Key Multi-Provider Ingestion:** Fetches real fixtures, live scores, venues, official club crests, and 20-club standings from the **ESPN Public Soccer API** out of the box, with optional `football-data.org` v4 (`FOOTBALL_DATA_API_KEY`) and API-Football (`RAPIDAPI_KEY`) adapters protected by TTL caching and a `CircuitBreaker`.
- **Three Runtime Data Modes (Switchable Live in UI):**
  - **Hybrid (Default):** Real ESPN fixtures & standings alongside 24 concurrent live simulated matches.
  - **Live API:** Exclusively real-world ESPN / `football-data.org` matches and standings.
  - **Sim 24:** 100% offline deterministic 24-match streaming showcase.
- **Editorial Light & Dark Mode UI:** Warm alabaster light theme & deep carbon dark theme with `Newsreader` + `Plus Jakarta Sans` + `JetBrains Mono` (`tabular-nums`), live horizontal **Event Wire**, interactive **Match Detail Drawer** (custom SVG momentum flow chart, head-to-head stat bars, minute-by-minute timeline, tactical lineups), **Standings & Player Leaders**, **Club & Player Explorer**, **Following Feed**, and **Predictions Arena** (with coin rewards and Pro unlock at 200 pts).
- **`O(1)` High-Frequency Render Isolation:** Normalized `matchesSlice` separates a stable filter index from volatile match entities and bypasses redundant Apollo cache normalization (`fetchPolicy: 'no-cache'`) on WebSocket subscription frames so routine score/stat updates re-render only the single affected memoized `MatchCard`.

---

## Quickstart (Zero API Keys Required)

### Option 1: Local Development (Zero External Services)
Requires **Node.js 22+** and **npm 10+**. Redis, MongoDB, and Kafka automatically use built-in in-memory fallbacks when their env vars are unset.

```bash
git clone https://github.com/deepali04/All-Football.git
cd All-Football

# Install server & client dependencies
npm run install:all

# Terminal 1 — Start Apollo Server 4 + graphql-ws + REST API (port 4000)
npm run dev:server

# Terminal 2 — Start Vite + React 19 frontend (port 5173)
npm run dev:client
```

Open **`http://localhost:5173`** for the live analytics dashboard, or **`http://localhost:4000/graphql`** for Apollo Sandbox.

### Option 2: Full Distributed Stack with Docker Compose (Redpanda/Kafka + Redis + MongoDB)
Runs the complete 5-container stack (**Redpanda Kafka broker**, **Redis 7**, **MongoDB 7**, **Server**, and **Nginx Client**):

```bash
docker compose up --build
```

- Frontend (Nginx + WebSocket proxy): **`http://localhost:3000`**
- Backend GraphQL & REST API: **`http://localhost:4000`**
- Redpanda Kafka external listener: **`localhost:19092`**

---

## Useful Commands

```bash
npm run typecheck   # Strict TypeScript checks across server & client
npm test            # Run all server & client Vitest unit/integration tests
npm run benchmark   # Run live 24-match graphql-ws latency & throughput benchmark
npm run build       # Build production server (tsc) and code-split client (Vite)
```

---

## API Quick Reference

| Protocol | Endpoint | Description |
| --- | --- | --- |
| GraphQL HTTP | `POST /graphql` | Queries (`leagues`, `liveMatches`, `standings`, `topScorers`, `topAssists`, `search`, `userProfile`, `predictions`, `streamMetrics`) & Mutations (`toggleFollowTeam`, `toggleFollowPlayer`, `createPrediction`, `setDataMode`, `setSimulatorConfig`, `triggerDemoGoal`) |
| GraphQL WS | `WS /graphql` | `graphql-ws` subscriptions (`matchUpdated`, `matchEventFeed`, `streamMetricsUpdated`) |
| REST | `GET /api/health` | Liveness, uptime, active match counts, and infrastructure adapter status |
| REST | `GET /api/metrics` | Live streaming transport, throughput, and rolling `p50` / `p95` latency metrics |
| REST | `GET /api/matches` | Active fixtures snapshot (`?leagueId=&status=&search=`) |
| REST | `GET /api/leagues/:id/standings` | Live 20-club competition standings with official crests & qualification zones |
| REST | `POST /api/simulator/control` | Adjust `dataMode`, `paused`, and `speedMultiplier` (`0.5x–8x`) |

---

## Author

Built and modernized by **Deepali Nagwade** ([@deepali04](https://github.com/deepali04)) · [Portfolio](https://deepali04.github.io/portfolio/)
