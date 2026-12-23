# All-Football — Global Live Scores, Standings, MLS & Squads

[![CI](https://github.com/deepali04/All-Football/actions/workflows/ci.yml/badge.svg)](https://github.com/deepali04/All-Football/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?logo=redux&logoColor=white)
![Apollo Server](https://img.shields.io/badge/Apollo_Server-4-311C87?logo=apollographql&logoColor=white)
![Apache Kafka](https://img.shields.io/badge/Kafka_%2F_Redpanda-Streaming-231F20?logo=apachekafka&logoColor=white)

A full-stack football app with a **FotMob-style 3-column Dark/Light UI**. It shows **100% real data** for **16 leagues, including MLS**: live and finished scores by date, **standings by season** (MLS Eastern & Western Conferences included), **every club in each league**, **current squads**, and full match pages with stats, events, lineups, and commentary.

It needs **no paid API keys**. All data comes from the public **ESPN Soccer API**, with official league logos and club crests. A separate **Stream Lab** (`/stream`) keeps the original real-time engineering demo: **24 concurrent simulated matches** streamed over **Apache Kafka / Redpanda** and **GraphQL WebSocket subscriptions (`graphql-ws`)** with **sub-100ms delivery**.

---

## Interface Showcase

### Home Match Center — Dark Mode (Leagues · Matches by League · Live News · Mini Table)
![All-Football Home Match Center](docs/screenshots/v3-home-dark.png)

### MLS — Eastern & Western Conference Tables with Season Picker
![All-Football MLS Conferences](docs/screenshots/v3-mls-conferences.png)

### Club Page — Inter Miami CF Current Squad by Position
![All-Football Inter Miami CF Squad](docs/screenshots/v3-inter-miami-squad.png)

### Match Page — Real Events Timeline, Stats, Lineups & Commentary
![All-Football Match Detail](docs/screenshots/v3-match-detail.png)

> Screenshots are reproducible with `scripts/capture-screenshots.sh` (headless Chrome against the running dev server).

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
| Automated Test Suite (`Vitest`) | **18 / 18 passing** (11 server + 7 client) | 100% green |

---

## Key Capabilities

- **16 Real Leagues, Including MLS:** Premier League, Champions League, LaLiga, FIFA World Cup, Bundesliga, **MLS**, Serie A, Europa League, Ligue 1, Liga MX, Eredivisie, Primeira Liga, EFL Championship, FA Cup, Brasileirão, and Saudi Pro League. Each uses its official light and dark logo.
- **Standings by Season:** A season picker on every league page (2022 → current). Multi-group tables are handled correctly: MLS Eastern & Western Conferences, World Cup groups, and the 36-club Champions League table, with qualification-zone colors and legends.
- **Every Club & Current Squad:** An All Teams tab lists every club in a league (for example, all 30 MLS clubs). Each club page shows the current squad grouped by position, plus the full season schedule.
- **Real Match Pages:** Score, venue, attendance, a filtered key-events timeline (goals, cards, substitutions), boxscore stat bars, starting XIs and substitutes with formations, and play-by-play commentary.
- **FotMob-Style UX:** Dark mode by default with a Light mode toggle, a `< Date >` picker that jumps to the nearest matchday on quiet days, `Live` / `By time` / `Following` filters, `Ctrl K` global search across leagues, clubs, and players, live ESPN news, and a mini-standings carousel.
- **Sign In & Follows:** Google and email sign-in to save followed clubs and players, behind a small account API (`/api/v3/account/*`) designed so Firebase Auth and Firestore can be swapped in at deploy time.
- **Stream Lab (`/stream`):** The original Apollo 4 + `graphql-ws` + Kafka/Redpanda pipeline, kept separate from the real-data pages. It streams 24 concurrent simulated matches and uses a normalized `O(1)` Redux match index so each score update re-renders only the affected `MatchCard`.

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
| REST (v3) | `GET /api/v3/leagues` | 16 supported leagues with official light/dark logos and available seasons |
| REST (v3) | `GET /api/v3/matches?date=YYYYMMDD` | Real matches for a date, grouped by league |
| REST (v3) | `GET /api/v3/leagues/:slug/standings?season=YYYY` | Standings by season (multi-group, e.g. MLS conferences) |
| REST (v3) | `GET /api/v3/leagues/:slug/teams` · `/teams/:teamId` | All clubs in a league · club squad, record, and season schedule |
| REST (v3) | `GET /api/v3/matches/:slug/:eventId` | Match page data: stats, key events, lineups, commentary |
| REST (v3) | `GET /api/v3/news?league=` · `GET /api/v3/search?q=` | Live ESPN news · search across leagues, clubs, and players |
| REST (v3) | `POST /api/v3/auth/google` · `/auth/login` · `/auth/register` | Sign-in, plus `/api/v3/account/:userId/follows` (and `/team`, `/player`) for saved follows |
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
