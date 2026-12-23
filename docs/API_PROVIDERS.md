# Football Data Providers & Hybrid Streaming Strategy

> **Related ADR:** [ADR-001: Multi-Provider Free API & Hybrid Live Simulator](./ADR/001-free-multi-provider-and-hybrid-simulator.md)

---

## 1. Why We Replaced the Hardcoded Paid RapidAPI Dependency

The original v1 codebase required a paid RapidAPI (`api-football`) subscription key hardcoded directly in `server/resolvers.js`. This created three issues:
1. **Security risk:** Credentials committed to source control.
2. **Broken local setup:** Contributors and portfolio reviewers could not run the application without purchasing an API subscription.
3. **Off-matchday cold start:** Even with a live API key, fewer than 20 top-flight European matches run simultaneously outside peak weekend kickoff windows, making it impossible to reliably showcase 20+ concurrent real-time match streams on demand.

---

## 2. Evaluated Free Football APIs (2026)

| Provider | Auth / Cost | Free Quota | Supported Top Leagues | Real-Time Depth | Verdict |
| --- | --- | --- | --- | --- | --- |
| **ESPN Public Soccer API** (`site.api.espn.com/apis/site/v2/sports/soccer/{slug}/scoreboard`) | **None (Zero-Key)** | Unofficial public JSON (cache aggressively) | EPL (`eng.1`), La Liga (`esp.1`), Serie A (`ita.1`), Bundesliga (`ger.1`), Ligue 1 (`fra.1`), UCL (`uefa.champions`), MLS (`usa.1`) | Live scores, match clock, team crests, scorers, match summary | **Adopted as Default Zero-Key Live Feed** |
| **football-data.org v4** (`api.football-data.org/v4`) | Free registered `X-Auth-Token` (€0/mo) | **10 requests/minute** | 12 major competitions (PL, PD, SA, BL1, FL1, CL, DED, PPL, ELC, etc.) | Official REST v4 standings, fixtures, teams, top scorers; delayed live scores on free tier | **Adopted as Official Free API Adapter** (auto-enabled when `FOOTBALL_DATA_API_KEY` is set) |
| **API-Football** (`api-football-v1.p.rapidapi.com`) | RapidAPI / API-Sports key | Free tier: **100 requests/day** | 1,200+ competitions | Live scores, lineups, player stats | **Supported as Optional Adapter** (auto-enabled when `RAPIDAPI_KEY` is set) |
| **OpenLigaDB** | None | Unlimited | German Bundesliga focused | Good for Bundesliga only; lacks other top-5 European leagues | Not adopted as primary (single-country scope) |
| **TheSportsDB** | Free test key | Limited free endpoints | Broad metadata & artwork | Limited live score depth on free tier | Not adopted |

---

## 3. Multi-Provider Adapter Architecture

All external and simulated feeds implement a single `IFootballDataProvider` contract normalized into All-Football domain types (`LiveMatch`, `League`, `StandingRow`, `TeamDetail`, `PlayerProfile`):

```text
IFootballDataProvider
├── EspnPublicProvider        # Zero-key live scores & schedules (15s TTL cache + circuit breaker)
├── FootballDataOrgProvider   # Official v4 standings, fixtures & top scorers (when FOOTBALL_DATA_API_KEY set)
├── RapidApiFootballProvider  # Optional API-Football v3 adapter (when RAPIDAPI_KEY set)
└── LiveMatchSimulator        # 24 concurrent European matches with minute-by-minute xG/shots/events/momentum
```

### Runtime Modes (`DATA_MODE`)

| Mode | Behavior | Best For |
| --- | --- | --- |
| **`hybrid`** *(Default)* | Fetches real league standings/fixtures from free APIs (ESPN / `football-data.org`) when online and supplements with the **24-Match Live Simulator** streaming real-time events over Kafka & `graphql-ws`. | Portfolio demos, always-on 24+ concurrent live matchboard, local development |
| **`live-api`** | Displays exclusively real-world matches & standings fetched from ESPN Public Soccer API (and `football-data.org` when keyed), cached in Redis/memory with automatic fallback notice when no real games are live. | Live matchday viewing |
| **`simulator`** | 100% offline deterministic 24-match live simulator with zero outbound HTTP calls. | Offline dev, automated CI, latency & load benchmarking |

---

## 4. Caching & Rate-Limit Safeguards

- **Scoreboards / Live Fixtures:** `15 seconds` cache TTL (well under `football-data.org` 10 req/min and polite to ESPN public endpoints).
- **Standings & Top Scorers:** `300 seconds` (5 minutes) cache TTL.
- **Teams & Squads:** `1800 seconds` (30 minutes) cache TTL.
- **Circuit Breaker:** If an upstream HTTP API times out (`> 4000 ms`) or returns `429`/`5xx`, the provider opens a `60s` cooldown circuit and serves cached or catalog/simulator data seamlessly so the UI never crashes or renders blank screens.
