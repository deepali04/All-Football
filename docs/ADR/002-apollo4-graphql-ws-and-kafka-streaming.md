# ADR-002: Apollo Server 4, graphql-ws Subscriptions, and Kafka/Redpanda Event Pipeline

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Deepali Nagwade (`@deepali04`)

## Context
All-Football v1 used EOL `apollo-server@3.12.0` with HTTP-only polling and direct synchronous API calls inside resolvers. It could not push sub-100ms live updates across 20+ concurrent matches or decouple ingestion from client fan-out.

## Decision
1. Upgrade the GraphQL runtime to **Apollo Server 4 (`@apollo/server`)** mounted on **Express** alongside dedicated **REST endpoints** (`/api/health`, `/api/metrics`, `/api/matches`).
2. Add **`graphql-ws`** WebSocket subscription transport on `/graphql` so clients receive incremental match updates without HTTP polling.
3. Introduce an event-streaming interface (`IMatchEventStream`) backed by **Apache Kafka / Redpanda (`kafkajs`)** on topic `football.match.events` when `KAFKA_BROKERS` is set, with a zero-dependency **InMemoryEventStream** fallback for single-command local development and CI tests.
4. Stamp every emitted event with `emittedAtMs` so broker latency and end-to-end WebSocket-to-UI latency (`p50` / `p95`) are continuously measured and surfaced via `/api/metrics` and the UI Telemetry Bar.

## Consequences
- **Positive:** Decoupled ingestion and client delivery; true push-based `< 100 ms` UI updates; drop-in production broker support via Docker Compose (Redpanda).
- **Trade-off:** Requires clean connection lifecycle teardown for HTTP, WebSocket, Kafka, Redis, and MongoDB during graceful shutdown and integration tests.
