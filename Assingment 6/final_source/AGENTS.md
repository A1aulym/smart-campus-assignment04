AGENTS.md — Smart Campus Room Availability Checker
Purpose and scope
A small React 18 + TypeScript + Vite application for checking availability of fictional study rooms. It uses local in-memory data and a fixed current time (540 minutes). The application checks availability; it does not create or save bookings. The explanation feature uses a deterministic mock adapter, not an external AI API.
Repository map
- src/main.tsx, src/App.tsx — entry point and application composition.
- src/lib/availability.ts — time validation and availability decisions.
- src/lib/filterRooms.ts, src/lib/rooms.ts — filtering and fictional room data.
- src/lib/explain.ts — validated mock explanation adapter.
- src/components/ — React interface components.
- src/hooks/useRoomSelection.ts — selection and result state.
- src/lib/*.test.ts — Vitest regression tests.
- README.md, package.json, package-lock.json — documentation and setup.
Setup and approved local commands
Use Node.js 18+ and npm 9+. Review package.json first.
- npm ci — install exact locked dependencies, only when local setup is approved.
- npm run dev — start a local development server.
- npm run test — run the existing Vitest suite.
- npm run lint — run ESLint.
- npm run typecheck — TypeScript check without emitting files.
- npm run build — produce a local build; do not deploy it.
  Do not claim that any command passed unless its actual output was inspected.
Acceptance criteria to preserve
1. Reject invalid intervals, including non-numeric values, and require 0 <= start < end <= 1440.
2. Require booking start strictly after the fixed current time; reject duration exceeding 120 minutes.
3. Reject blocked rooms and overlapping bookings, but allow intervals that only touch existing booking endpoints.
4. Preserve capacity/equipment filtering and clear stale results when room selection or filters change.
5. Never mutate the original room/bookings data; explanations must not change the deterministic availability result.
Coding and review rules
- Keep changes minimal and within the requested scope; prefer pure TypeScript functions.
- Do not add design patterns unless a concrete maintainability problem justifies them.
- Preserve reason codes, accessible feedback, and existing behavior unless the approved task explicitly changes them.
- Add focused regression tests for changed behavior where feasible; do not remove or weaken tests to make them pass.
- Before edits, identify affected files and expected risks. After edits, show the diff and report exact command results, failures, and untested behavior.
- Treat all AI suggestions as unverified until checked against the repository and real command output.
Prohibited actions and approval gates
- Never read, expose, print, commit, or upload secrets, .env values, credentials, or real personal information.
- Never deploy, publish, push to a production service, or change infrastructure.
- Never run destructive commands (such as rm -rf, git reset --hard, force-push, or mass deletion).
- Never install, remove, or upgrade dependencies, or edit lockfiles, without explicit human approval.
- Do not introduce authentication, a backend, database, external API, or booking persistence without approval.
- Do not modify unrelated files or merge code automatically.
- Require human review of proposed code changes, test evidence, and residual risks before merge or release.