# GoalMate — Global Live Scores, Predictions, MLS & Squads

[![CI](https://github.com/deepali04/GoalMate/actions/workflows/ci.yml/badge.svg)](https://github.com/deepali04/GoalMate/actions/workflows/ci.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.6-764ABC?logo=redux&logoColor=white)
![Apollo Server](https://img.shields.io/badge/Apollo_Server-4-311C87?logo=apollographql&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth_%26_Firestore-FFCA28?logo=firebase&logoColor=black)
![Cloud Run](https://img.shields.io/badge/Google_Cloud_Run-Live-4285F4?logo=googlecloud&logoColor=white)

**Live App:** [https://goalmate.cloud.run](https://goalmate.cloud.run)

A full-stack football companion built with the **Pitchside Broadcast** UI (midnight navy canvas, frosted glass cards, electric mint accents, and Dark/Light mode). It delivers **100% real data** for **16 leagues, including MLS**: live and finished scores by date, **Spoiler-Free Mode**, **Private Prediction Leagues** with friends, **Catch Me Up** 3-line match summaries, a spoiler-free **1–10 Excitement Rating**, **standings by season**, **every club & current squad**, and full match centers.

It needs **no paid API keys**. All live football data comes from the public **ESPN Soccer API** with official league logos and club crests, while user accounts, followed clubs/players, and prediction leagues persist in **Firebase Auth + Firestore (`goalmate-db`)**. A separate **Stream Lab** (`/stream`) preserves the real-time engineering demo: **24 concurrent simulated matches** streamed over **Apache Kafka / Redpanda** and **GraphQL WebSocket subscriptions (`graphql-ws`)** with **sub-100ms delivery**.

---

## Interface Showcase

### Home Match Center — Pitchside Broadcast (League Pill Bar · Hero Match Strip · Spoiler-Free · Live News & Table)
![GoalMate Home Match Center](docs/screenshots/v3-home-dark.png)

### Private Prediction Leagues — Invite Codes, Real Matchday Picks & Live Firestore Leaderboard
![GoalMate Private Prediction Leagues](docs/screenshots/v3-predictions.png)

### Match Center — Catch Me Up Summary, Spoiler-Free Excitement Rating, Events & Stats
![GoalMate Match Detail](docs/screenshots/v3-match-detail.png)

### MLS — Eastern & Western Conference Tables with Season Picker
![GoalMate MLS Conferences](docs/screenshots/v3-mls-conferences.png)

### Club Page — Inter Miami CF Current Squad by Position
![GoalMate Inter Miami CF Squad](docs/screenshots/v3-inter-miami-squad.png)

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

    subgraph Backend["Node.js 22 + TypeScript Server (Cloud Run)"]
        GQL["Apollo Server 4\nHTTP /graphql"]
        WS["graphql-ws Server\nWS /graphql Subscriptions"]
        REST["Express REST API\n/api/v3/* (ESPN + RS256 Firebase Auth)"]
        CACHE["Redis 7 Cache\n(In-Memory Fallback)"]
        METRICS --> WS
        GQL <--> CACHE
        REST <--> CACHE
    end

    subgraph Persistence["Firebase Auth & Firestore (goalmate-db)"]
        FBAUTH["Google Sign-In\n(RS256 ID Token Verification)"]
        FS["Firestore Collections\n(followed_teams, followed_players,\nprediction_leagues, predictions)"]
    end

    subgraph Frontend["Vite 6 + React 19 + TypeScript Client"]
        APOLLO["Apollo Client\nHTTP + GraphQLWsLink Split Link"]
        REDUX["Redux Toolkit Store\n(UI, Spoiler-Free, Account & Follows)"]
        UI["Pitchside Broadcast UI\n(Matchday, Predictions, Catch Me Up,\nStandings, Club & Player Profiles)"]
        WS <--> APOLLO
        GQL <--> APOLLO
        FBAUTH --> UI
        FS <--> UI
        APOLLO --> REDUX --> UI
    end
```

Deep-dive technical specifications & Architecture Decision Records live in:
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — System design, latency budget, API contracts, and state architecture
- [docs/API_PROVIDERS.md](docs/API_PROVIDERS.md) — Free football API evaluation, caching TTLs, and circuit-breaker design
- [docs/ADR/](docs/ADR/) — Architecture Decision Records (`001` Data Providers, `002` Apollo 4 + Kafka Streaming, `003` Frontend Modernization)
- [docs/ROADMAP.md](docs/ROADMAP.md) — Milestone PR log

---

## Verified Benchmarks & Tests

Reproducible locally via `npm run benchmark` ([`server/src/benchmark.ts`](server/src/benchmark.ts)), driving **240 live match update frames** across **24 concurrent European matches** through the event stream and a live `graphql-ws` WebSocket subscriber:

| Metric | Measured Result | Target SLA |
| --- | --- | --- |
| Concurrent Active Matches | **24 simulated + 30 live ESPN (54 total)** | `20+` |
| End-to-End WebSocket Delivery (`p50`) | **1.0 ms** | `< 100 ms` |
| End-to-End WebSocket Delivery (`p95`) | **1.0 ms** | `< 100 ms` |
| End-to-End WebSocket Delivery (`max`) | **6.0 ms** | `< 100 ms` |
| Broker Dispatch Latency (`p50` / `p95`) | **0.2 ms / 1.0 ms** | `< 25 ms` |
| Sustained Throughput | **353.4 events / sec** | — |
| Automated Test Suite (`Vitest`) | **21 / 21 passing** (12 server + 9 client) | 100% green |

---

## Key Capabilities

- **Pitchside Broadcast UI:** Midnight navy (`#070b12`) & frosted glass cards with electric mint (`#00e599`) accents, a horizontal `LeaguePillBar`, a featured Hero Match Strip with club-hex borders, and a Light Mode toggle.
- **Spoiler-Free Mode:** Toggle `Spoiler-Free` on the matchday bar to hide live and finished scores (and Catch Me Up summaries) until you tap **Reveal**.
- **Private Prediction Leagues (`/predictions`):** Create or join friend leagues using a 6-character invite code (`GM...`), predict scorelines on real upcoming ESPN fixtures, and track a live Firestore leaderboard (`+3 pts` exact scoreline, `+1 pt` right outcome).
- **Catch Me Up & Excitement Rating:** Every live or finished match page includes a 3-line **Catch Me Up** summary generated from match events/stats plus a spoiler-free **1.0–10.0 Worth Watching?** rating.
- **16 Real Leagues, Including MLS:** Premier League, Champions League, LaLiga, FIFA World Cup, Bundesliga, **MLS**, Serie A, Europa League, Ligue 1, Liga MX, Eredivisie, Primeira Liga, EFL Championship, FA Cup, Brasileirão, and Saudi Pro League — each with official light and dark logos.
- **Standings by Season & Knockout Brackets:** Season picker on every league page (2022 → current), multi-group tables (MLS Eastern/Western Conferences, World Cup groups, 36-club Champions League), and knockout bracket views.
- **Every Club, Squad & Player Profile:** Full club rosters by position, season schedules, and dedicated player profile pages with photos and stats.
- **Verified Firebase Auth & Firestore:** Google Sign-In backed by `RS256` Firebase ID token verification on the server and Firestore security rules on `goalmate-db` for persistent follows, leagues, and predictions.
- **Stream Lab (`/stream`):** The Apollo 4 + `graphql-ws` + Kafka/Redpanda real-time demo streaming 24 concurrent simulated matches with an `O(1)` normalized Redux match index.

---

## Quickstart (Zero API Keys Required)

### Option 1: Local Development (Zero External Services)
Requires **Node.js 22+** and **npm 10+**. Redis, MongoDB, and Kafka automatically use built-in in-memory fallbacks when their env vars are unset.

```bash
git clone https://github.com/deepali04/GoalMate.git
cd GoalMate

# Install server & client dependencies
npm run install:all

# Terminal 1 — Start Apollo Server 4 + graphql-ws + REST API (port 4000)
npm run dev:server

# Terminal 2 — Start Vite + React 19 frontend (port 5173)
npm run dev:client
```

Open **`http://localhost:5173`** for the live app, or **`http://localhost:4000/graphql`** for Apollo Sandbox.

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
| REST (v3) | `POST /api/v3/auth/google` · `/api/v3/account/:userId/follows*` | Verified Firebase `RS256` ID token auth and Bearer-protected follows endpoints |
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
