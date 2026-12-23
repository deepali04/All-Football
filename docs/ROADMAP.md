# All-Football v2 — Engineering Roadmap & PR Task Board

This project is executed as a production-style milestone (**v2.0 Modernization**) using tracked GitHub Issues, scoped feature branches, and Pull Requests targeting `main`.

---

## Milestone Task Board

| Task | GitHub Issue | Branch | Primary Scope | Status |
| --- | --- | --- | --- | --- |
| **Task 1** | [#1](https://github.com/deepali04/All-Football/issues/1) | `docs/architecture-and-governance` | Architecture docs, API provider spec, ADRs, PR/Issue templates, secret & metadata cleanup | Merged ([PR #8](https://github.com/deepali04/All-Football/pull/8)) |
| **Cleanup** | [#9](https://github.com/deepali04/All-Football/issues/9) | `chore/cleanup-legacy-v1-code` | Remove legacy v1 CRA 3 / React 16 `client/` and Apollo 3 JS `server/` code before v2 implementation | Merged ([PR #10](https://github.com/deepali04/All-Football/pull/10)) |
| **CI/CD** | [#11](https://github.com/deepali04/All-Football/issues/11) | `chore/setup-ci-cd` | GitHub Actions CI (`hygiene`, `server`, `client`, `docker`), CD release artifacts, and Dependabot | Merged ([PR #12](https://github.com/deepali04/All-Football/pull/12)) |
| **Task 2** | [#2](https://github.com/deepali04/All-Football/issues/2) | `feat/backend-apollo4-ws` | TypeScript Express + Apollo Server 4 + `graphql-ws` subscriptions + REST API + Redis/Mongo abstraction | Merged ([PR #16](https://github.com/deepali04/All-Football/pull/16)) |
| **Task 3** | [#3](https://github.com/deepali04/All-Football/issues/3) | `feat/kafka-streaming-and-providers` | Apache Kafka / Redpanda (`kafkajs`) pipeline + latency tracker + ESPN / `football-data.org` adapters + 24-Match Live Simulator | Merged ([PR #17](https://github.com/deepali04/All-Football/pull/17)) |
| **Task 4** | [#4](https://github.com/deepali04/All-Football/issues/4) | `feat/frontend-vite-ts-redux` | Migrate `client/` from CRA 3 / React 16 to Vite + React 19 + TypeScript + Redux Toolkit + Apollo WS Split Link | Merged ([PR #18](https://github.com/deepali04/All-Football/pull/18)) |
| **Task 5** | [#5](https://github.com/deepali04/All-Football/issues/5) | `feat/editorial-analytics-ui` | Editorial Light & Dark Mode UI: 24+ live matchboard, latency telemetry bar, match detail drawer, standings, club/player explorer, following & predictions | Merged ([PR #19](https://github.com/deepali04/All-Football/pull/19)) |
| **Task 6** | [#6](https://github.com/deepali04/All-Football/issues/6) | `chore/docker-tests-ci` | `docker-compose.yml` (Redpanda/Kafka, Redis, MongoDB, Server, Client), Dockerfiles, Vitest suites, real ESPN standings & HashRouter resilience | Merged ([PR #20](https://github.com/deepali04/All-Football/pull/20)) |
| **Task 7** | [#7](https://github.com/deepali04/All-Football/issues/7) | `docs/portfolio-readme-benchmarks` | Browser visual audit (Light & Dark), screenshots, real latency/concurrency benchmarks, rewritten `README.md`, `PORTFOLIO_SYNC.md` | Ready for Review |

---

## Definition of Done (Per Pull Request)

Every Pull Request merged into `main` must meet all of the following criteria:
1. Linked to its corresponding GitHub Issue (`Closes #N`).
2. Strict TypeScript compilation passes (`npm run typecheck`) with zero errors.
3. All relevant unit and integration tests pass (`npm test`).
4. Zero hardcoded credentials, API keys, or environment-specific URLs.
5. Clear PR description documenting architecture notes, changes, and verification evidence.

---

## Portfolio & Resume Alignment (Post-Task 7)

Once Tasks 1–7 are merged and benchmarked, we will verify and align the project summary on `https://deepali04.github.io/portfolio/` so every listed capability (stack, concurrent live match count, measured p95 latency, free-API + Kafka/WebSocket streaming architecture) matches verified measurements from this repository.
