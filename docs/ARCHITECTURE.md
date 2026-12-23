# All-Football v2 — System Architecture

> **Status:** Approved Blueprint · **Milestone:** v2.0 Modernization · **Owner:** Deepali Nagwade (`@deepali04`)

---

## 1. Architectural Goals

All-Football v2 is a real-time European soccer analytics platform engineered to satisfy five core system requirements:

1. **High-Concurrency Real-Time Streaming:** Stream live match telemetry across **20+ concurrent matches** (default: 24 matches across Premier League, La Liga, Serie A, Bundesliga, Ligue 1, and UEFA Champions League).
2. **Sub-100ms End-to-End UI Reconciliation:** Deliver match event patches from backend event production through the event stream and WebSocket transport into the Redux Toolkit store and React UI in **under 100 ms** (measured continuously via `emittedAtMs` telemetry).
3. **Zero-Key Out-of-the-Box Operability:** Run locally with a single command and zero paid API keys using free live soccer APIs (**ESPN Public Soccer API**, optional free **`football-data.org` v4**) combined with a deterministic **24-Match Live Simulator**.
4. **Clean Infrastructure Abstraction:** Support full production infrastructure (**Apache Kafka / Redpanda**, **Redis**, **MongoDB**) via Docker Compose while providing zero-dependency in-memory fallbacks for rapid local development and automated CI testing.
5. **Maintainable, Strictly Typed Full-Stack Codebase:** Strict TypeScript end-to-end across both `server/` (Apollo Server 4 + Express + `graphql-ws`) and `client/` (Vite + React 19 + Redux Toolkit + Apollo Client).

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Ingestion["1. Multi-Provider Data Ingestion"]
        ESPN["ESPN Public Soccer API\n(Zero-Key Live Feed)"]
        FD["football-data.org v4\n(Free Tier API Token)"]
        RAPID["API-Football\n(Optional Legacy Adapter)"]
        SIM["24-Match Live Simulator\n(xG, Shots, Events, Clock)"]
        COORD["Provider Coordinator\n(Hybrid / Live / Sim Modes)"]
        ESPN --> COORD
        FD --> COORD
        RAPID --> COORD
        SIM --> COORD
    end

    subgraph Streaming["2. Event Streaming Backbone"]
        PROD["Match Event Producer"]
        BUS["Apache Kafka / Redpanda\nTopic: football.match.events\n(Fallback: InMemoryEventStream)"]
        CONS["Match Event Consumer\n+ Latency Histogram (p50/p95)"]
        COORD --> PROD --> BUS --> CONS
    end

    subgraph API["3. Backend Service (Node.js 22 + TypeScript)"]
        WS["graphql-ws Server\n(WS /graphql Subscriptions)"]
        GQL["Apollo Server 4\n(HTTP /graphql Queries & Mutations)"]
        REST["Express REST Layer\n(/api/health, /api/metrics, /api/matches)"]
        CACHE["Cache Adapter\n(Redis -> In-Memory Fallback)"]
        STORE["Persistence Adapter\n(MongoDB -> In-Memory Fallback)"]
        CONS --> WS
        CONS --> CACHE
        GQL <--> CACHE
        GQL <--> STORE
        REST <--> CACHE
    end

    subgraph Client["4. Frontend SPA (Vite + React 19 + TS)"]
        LINK["Apollo Split Link\n(HTTP + GraphQLWsLink)"]
        REDUX["Redux Toolkit Store\n(Normalized Match Entities +\nLatency Telemetry Slice)"]
        UI["Editorial Light/Dark UI\n(Matchboard, Detail Drawer,\nStandings, Explorer, Predictions)"]
        WS <--> LINK
        GQL <--> LINK
        LINK --> REDUX --> UI
    end
```

---

## 3. Real-Time Event Flow & Latency Budget

Every live telemetry update (score change, shot, xG delta, card, substitution, possession shift, or match clock tick) flows through a single event-driven pipeline:

```mermaid
sequenceDiagram
    participant Engine as Provider / 24-Match Simulator
    participant Bus as Kafka / Redpanda (or In-Memory Bus)
    participant Consumer as Event Consumer + Metrics
    participant WS as graphql-ws PubSub
    participant Client as Apollo Client + Redux Toolkit
    participant DOM as React 19 Matchboard

    Engine->>Bus: publish(MatchUpdateEvent { matchId, patch, emittedAtMs })
    Bus->>Consumer: deliver(message) [broker latency recorded]
    Consumer->>WS: publish("MATCH_UPDATED", payload)
    WS-->>Client: WebSocket push frame (graphql-ws)
    Client->>Client: dispatch(matchPatchReceived) + compute (now - emittedAtMs)
    Client->>DOM: O(1) normalized entity update -> targeted card re-render
```

### End-to-End Latency Budget (`< 100 ms` SLA)

| Pipeline Stage | Target Budget | Notes |
| --- | --- | --- |
| Event serialization & broker publish | `1 – 10 ms` | `< 1 ms` in-memory fallback; `~5 – 15 ms` local Redpanda/Kafka |
| Consumer deserialization & PubSub fanout | `1 – 5 ms` | Zero-copy object dispatch to subscribed topics |
| `graphql-ws` WebSocket frame delivery | `2 – 20 ms` | Persistent TCP socket; avoids HTTP polling overhead |
| Redux Toolkit normalized entity patch | `< 3 ms` | `createEntityAdapter` / keyed dictionary patch (`O(1)` lookup by `matchId`) |
| React 19 selective component reconciliation | `2 – 15 ms` | Memoized match rows subscribe only to their own `matchId` selector |
| **Total End-to-End Reconciliation** | **`< 100 ms`** | Continuously measured & displayed in the live UI Telemetry Bar (`p50` / `p95`) |

---

## 4. API Surface Design

### 4.1 GraphQL Schema (`/graphql` HTTP & WebSocket)

**Queries**
- `liveMatches(leagueId: Int, status: MatchStatus, search: String): [LiveMatch!]!`
- `match(id: ID!): LiveMatch`
- `leagues: [League!]!`
- `standings(leagueId: Int!, season: Int): [StandingRow!]!`
- `topScorers(leagueId: Int!): [PlayerLeaderboardEntry!]!`
- `topAssists(leagueId: Int!): [PlayerLeaderboardEntry!]!`
- `team(id: Int!): TeamDetail`
- `teamSquad(teamId: Int!): [SquadPlayer!]!`
- `player(id: Int!): PlayerProfile`
- `search(query: String!): SearchResults!`
- `userProfile(userId: ID!): UserProfile!`
- `predictions(userId: ID!): [Prediction!]!`
- `streamMetrics: StreamMetrics!`

**Mutations**
- `createPrediction(input: CreatePredictionInput!): Prediction!`
- `toggleFollowTeam(userId: ID!, teamId: Int!): UserProfile!`
- `toggleFollowPlayer(userId: ID!, playerId: Int!): UserProfile!`
- `setDataMode(mode: DataMode!): StreamMetrics!`
- `setSimulatorConfig(paused: Boolean, speedMultiplier: Float): StreamMetrics!`

**Subscriptions (`graphql-ws`)**
- `matchUpdated(leagueId: Int, matchId: ID): MatchUpdateEnvelope!`
- `matchEventFeed(leagueId: Int): MatchEventEnvelope!`
- `streamMetricsUpdated: StreamMetrics!`

### 4.2 REST Endpoints (`/api/*`)

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Liveness & readiness probe (server uptime, data mode, Kafka/Redis/Mongo adapter status) |
| `GET` | `/api/metrics` | Real-time streaming metrics (`activeMatches`, `transport`, `eventsPublished`, `eventsPerSec`, `latencyMs: { p50, p95, avg, max }`) |
| `GET` | `/api/matches` | Snapshot of active matches (supports `?leagueId=&status=&search=`) |
| `GET` | `/api/matches/:id` | Full match detail including stats, timeline events, momentum series, and lineups |
| `GET` | `/api/leagues` | Supported competitions metadata |
| `GET` | `/api/leagues/:id/standings` | Competition table with form & goal differential |
| `POST` | `/api/simulator/control` | Adjust simulation speed (`1x` / `2x` / `4x`), pause/resume, or switch data mode |

---

## 5. Frontend State Architecture (Redux Toolkit + Apollo Client)

To avoid unnecessary full-list re-renders when 24+ concurrent matches update multiple times per second:

- **Apollo Client** handles initial hydration queries, mutations, and maintains the persistent `GraphQLWsLink` subscription channel.
- **Redux Toolkit** acts as the high-frequency normalized client state store:
  - `matchesSlice`: Normalized entity map (`entities: Record<string, LiveMatch>`, `ids: string[]`) + per-match `lastFlashAt` timestamps for subtle goal/card pulse animations.
  - `telemetrySlice`: Sliding window (last 100 events) computing live client-side `p50`, `p95`, and latest end-to-end UI reconciliation latency (`Date.now() - emittedAtMs`), WebSocket connection state, and backend transport status.
  - `filtersSlice`: Active league filter, match status tab (`ALL`, `LIVE`, `HT`, `FT`, `FOLLOWING`), search query, and sort order.
  - `userSlice`: Followed team/player IDs, predictions ledger, coin balance, and Pro tier progress (`200` coins).
  - `uiSlice`: Theme (`light` | `dark`, persisted to `localStorage`), selected `activeMatchId` for the Match Detail Drawer, and active navigation route.

---

## 6. Persistence & Cache Abstraction

Both Redis and MongoDB are strictly optional at runtime:
- **Cache (`ICacheAdapter`):** Connects to `REDIS_URL` if configured and reachable; otherwise automatically falls back to a TTL-bounded `InMemoryCacheAdapter`.
- **Database (`IUserRepository`):** Connects to `MONGODB_URI` if configured and reachable; otherwise uses an `InMemoryUserRepository` pre-seeded with a demo guest profile so Following and Predictions work immediately with zero setup.
- **Docker Compose (`docker-compose.yml`):** Provisions real **Redpanda (Kafka API)**, **Redis 7**, and **MongoDB 7** containers so the full distributed stack can be run locally with `docker compose up --build`.

---

## 7. Security & Operational Hygiene

- **Zero Hardcoded Secrets:** All third-party API keys (`FOOTBALL_DATA_API_KEY`, `RAPIDAPI_KEY`) and database URLs are strictly read from environment variables and ignored via `.gitignore`.
- **Rate-Limit Protection:** External free API responses are cached with competition-appropriate TTLs (`15s` live scores, `300s` standings/rosters) and wrapped in a circuit breaker to avoid upstream `HTTP 429` throttling.
- **CI Quality Gates:** GitHub Actions verifies TypeScript strict typechecking, Vitest unit/integration tests, and production builds on every Pull Request to `main`.
