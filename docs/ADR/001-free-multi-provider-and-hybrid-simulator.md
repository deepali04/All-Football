# ADR-001: Multi-Provider Free Football API Strategy & Hybrid Live Simulator

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Deepali Nagwade (`@deepali04`)

## Context
All-Football v1 depended exclusively on a hardcoded RapidAPI (`api-football`) key. Without a paid key, the application failed to load matches, standings, teams, or players. Furthermore, live European soccer fixtures cluster on weekend kickoffs, meaning visitors inspecting the app outside match windows see zero live games.

## Decision
Implement a **Multi-Provider Data Adapter** (`IFootballDataProvider`) supporting:
1. **ESPN Public Soccer API (`site.api.espn.com`)** as the default zero-key live scores and fixture adapter (with TTL caching and circuit breaker).
2. **`football-data.org` v4 Free Tier** (`10 req/min`, 12 major European competitions) automatically enabled when `FOOTBALL_DATA_API_KEY` is provided.
3. **API-Football (RapidAPI)** retained purely as an optional adapter when `RAPIDAPI_KEY` is configured via environment variable.
4. **24-Match Live Match Simulator** integrated in `hybrid` (default) and `simulator` modes to guarantee 20+ concurrent live European matches emitting real-time xG, shots, possession, cards, and momentum curves 24/7.

## Consequences
- **Positive:** Zero-key local onboarding (`npm run dev` works immediately); authentic live scores when real matches are underway; continuous 24-match streaming showcase at any hour.
- **Trade-off:** Maintaining normalized mappers across multiple provider payloads requires disciplined unit tests per adapter (covered in Issue #3 and Issue #6).
