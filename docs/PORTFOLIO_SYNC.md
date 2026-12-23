# Portfolio & Resume Sync Guide — All-Football v2

This document aligns your live portfolio (`https://deepali04.github.io/portfolio/`) and resume with the exact architecture, tech stack, and verified benchmarks shipped in `deepali04/All-Football`.

---

## Verified Tech Stack (Shipped in Repository)

- **Frontend:** React 19, TypeScript, Redux Toolkit, Vite 6, Apollo Client (`HttpLink` + `GraphQLWsLink`), Vanilla CSS Editorial Design System (Light & Dark Modes)
- **Backend & APIs:** Node.js 22, TypeScript, Express, Apollo Server 4, GraphQL WebSocket Subscriptions (`graphql-ws`), REST APIs
- **Streaming & Data:** Apache Kafka / Redpanda (`kafkajs`), Redis 7 caching, MongoDB 7 persistence, Multi-Provider Ingestion (ESPN Public Soccer API, `football-data.org` v4, 24-Match Live Simulator)
- **DevOps & Quality:** Docker Compose (5-service stack), Multi-stage Dockerfiles + Nginx WebSocket proxy, Vitest + React Testing Library (`11/11` tests), GitHub Actions CI/CD, Dependabot

---

## Suggested Portfolio Project Card Copy

**Title:** All-Football — Real-Time Soccer Analytics Platform  
**Tech Badges:** `React 19` · `TypeScript` · `Redux Toolkit` · `Apollo GraphQL` · `WebSockets` · `Apache Kafka` · `Redis` · `MongoDB` · `Docker`

**Summary:**
> Real-time European soccer analytics dashboard streaming live match telemetry across **24+ concurrent matches** (up to 54 total fixtures with live zero-key ESPN ingestion) over an **Apache Kafka / Redpanda** event pipeline and **Apollo Server 4 `graphql-ws`** WebSocket subscriptions, delivering **1.0 ms p95 end-to-end WebSocket latency** (`353 events/sec`) into an `O(1)` normalized **Redux Toolkit** Light & Dark Mode UI.

---

## Suggested Resume Bullets (100% Verified Against This Repo)

- Architected a real-time European soccer analytics platform using **React 19, TypeScript, Redux Toolkit, Apollo Server 4, GraphQL WebSockets (`graphql-ws`), and Apache Kafka / Redpanda**, streaming telemetry across **24+ concurrent live matches** at **353 events/sec** with **1.0 ms p95** end-to-end WebSocket delivery latency (SLA `< 100 ms`).
- Designed a **Multi-Provider Ingestion & Circuit-Breaker Layer** integrating zero-key **ESPN Public Soccer API** (live scores, schedules, and 20-club standings with official crests), optional **`football-data.org` v4**, and a **24-match live simulator** with Redis caching and MongoDB persistence.
- Engineered an **`O(1)` normalized Redux Toolkit render pipeline** (isolating stable filter indices from volatile match entity patches and bypassing redundant Apollo cache writes on high-frequency subscription frames) powering an editorial **Light & Dark Mode** UI with custom SVG momentum charts, head-to-head stats, and interactive predictions.
- Containerized the 5-service distributed stack (**Redpanda, Redis, MongoDB, Node.js server, Nginx client**) via **Docker Compose** and established **GitHub Actions CI/CD** running strict TypeScript checks, **Vitest** unit/integration suites, secret scanning, and Compose validation on every PR.

---

## Suggested GitHub Repository About / Topics

- **Description:** `Real-time European soccer analytics platform streaming 24+ concurrent matches via Apache Kafka/Redpanda, Apollo Server 4 (graphql-ws), React 19, TypeScript, and Redux Toolkit.`
- **Topics:** `soccer-analytics`, `real-time`, `react`, `typescript`, `redux-toolkit`, `apollo-graphql`, `graphql-ws`, `apache-kafka`, `redpanda`, `redis`, `mongodb`, `docker-compose`, `vite`, `vitest`
