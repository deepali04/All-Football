# ADR-003: Frontend Migration to Vite, React 19, TypeScript, Redux Toolkit, and Custom Design System

- **Status:** Accepted
- **Date:** 2026-12-23
- **Deciders:** Deepali Nagwade (`@deepali04`)

## Context
All-Football v1 `client/` ran on legacy Create React App (`react-scripts@3.4.3`), `react@16.13.0`, untyped JavaScript, and mixed three conflicting UI libraries (`material-ui@0.20.2`, `@material-ui/core@4.12.4`, and `bootstrap@5.2.3` + `react-bootstrap`). Build times were slow, bundle bloat was severe, and there was no normalized state management for high-frequency live updates.

## Decision
1. Migrate `client/` to **Vite + React 19 + strict TypeScript**.
2. Introduce **Redux Toolkit** with normalized match entity state (`matchesSlice`) and a dedicated `telemetrySlice` to reconcile high-frequency WebSocket patches in `O(1)` time without re-rendering unrelated match cards.
3. Configure **Apollo Client** with a `split()` link routing queries/mutations over HTTP and subscriptions over `GraphQLWsLink`.
4. Replace the three legacy UI libraries with a cohesive, lightweight **Vanilla CSS editorial design system** featuring first-class **Light & Dark modes**, tabular numeric typography for live match telemetry, and responsive layout primitives.

## Consequences
- **Positive:** Sub-second HMR dev experience, dramatically smaller production bundle, strict compile-time safety across GraphQL and Redux payloads, and a crisp, original editorial aesthetic.
- **Trade-off:** Full rewrite of legacy CRA components, tracked cleanly across Issue #4 (scaffolding & state) and Issue #5 (UI & visual polish).
