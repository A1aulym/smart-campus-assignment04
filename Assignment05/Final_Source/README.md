# Smart Campus Room Availability Checker

A small React/TypeScript application for checking availability of **fictional** campus study rooms. It filters a room catalog by attendees and equipment, validates a requested time range against existing bookings, displays a day timeline, and can show a deterministic **AI Explanation (Mock)**. The application does not create or save bookings.

**Scope:** local in-memory fixtures only; no authentication, server, database, external AI request, or persistent booking storage. Do not submit real credentials or personal data.

## Tech stack and requirements

- React 18, TypeScript 5, Vite 5, Tailwind CSS 3, Lucide React
- Vitest 2 for automated logic tests; ESLint and TypeScript checks
- Node.js 18+ and npm 9+ (versions listed for the existing toolchain, not a fresh-install verification)
- A `package-lock.json` is included for repeatable installs with `npm ci` when dependency setup is approved.

## Room and data

`src/lib/rooms.ts` contains one fictional room: `b-204` (B-204 · Engineering Block), capacity 30, with projector and whiteboard. It has one booking, Calculus 101, from **600 to 660 minutes** (10:00–11:00). `CURRENT_TIME` is fixed at **540 minutes** (09:00). Other room states and boundary inputs are exercised through test fixtures.

## Supported behavior

- Filter rooms by required capacity/equipment and show an empty state when none match.
- Accept time inputs in minutes after midnight; enforce `0 <= start < end <= 1440`, start strictly after the fixed current time and duration at most 120 minutes.
- Reject blocked rooms and overlapping intervals; intervals that touch only at an endpoint are allowed.
- Display availability reasons and visualize bookings and the requested interval on a timeline.
- Clear a previous availability result when the start/end inputs or the room/filter selection change. Entered intervals may continue to appear on the timeline as a **pending** request, even when no result is shown.
- Provide an optional deterministic explanation through the validated local mock adapter in `src/lib/explain.ts`. This explanation does not alter the availability decision.
- Preserve original room/booking fixtures without mutation.

## Project map

```text
AGENTS.md                      AI agent scope, safe commands and approval rules
src/main.tsx                   React entry point
src/App.tsx                    Application composition
src/components/                Room selector, form, timeline, feedback and explain card
src/hooks/useRoomSelection.ts  Shared room, filter, pending and result state
src/lib/rooms.ts               Fictional catalog and fixed current time
src/lib/availability.ts        Validation and availability decisions
src/lib/filterRooms.ts         Room filtering
src/lib/explain.ts             Validated mock explanation adapter
src/lib/format.ts              Minute-to-clock formatting
src/lib/*.test.ts              Six Vitest files (logic, scenarios, regression)
package.json                   Npm scripts and dependencies
package-lock.json              Dependency lockfile
```

The six test files are:

- `src/lib/availability.test.ts`
- `src/lib/filterRooms.test.ts`
- `src/lib/explain.test.ts`
- `src/lib/roomSwitching.test.ts`
- `src/lib/task05.scenarios.test.ts`
- `src/lib/task07.regression.test.ts`

## Setup and commands

Review `AGENTS.md` first. With approval to install dependencies in a local, non-production environment:

```bash
npm ci                 # install dependencies exactly from package-lock.json
npm run dev            # local development server
npm run test           # Vitest run
npm run lint           # ESLint
npm run typecheck      # TypeScript, no emit
npm run build          # local Vite production build (does not deploy)
npm run preview        # preview built site locally
```

These are available scripts, **not** a claim that clean-clone setup was verified. `npm ci` may require access to the package registry.

## Verification record — Assignment #05

On **20 November 2026**, Bolt.new reported running these commands on the current Assignment #05 copy:

| Check | Baseline before two code fixes | After two code fixes |
|---|---|---|
| `npm run test` | 74 passed, 0 failed (6 files) | 74 passed, 0 failed (6 files) |
| `npm run lint` | 1 error (`src/App.tsx`: unused `selectedRoomId`) | 0 errors, 0 warnings |
| `npm run typecheck` | Passed | Passed |
| `npm run build` | Succeeded | Succeeded |

The final build reported an outdated `caniuse-lite` notice, **not** a build failure. These values are reports of actual Bolt.new runs, not a locally repeated execution. This README was synchronized separately afterward, without changes to code, tests, package metadata or lockfile; no new automated run is claimed for this documentation-only edit.

## Known limitations and safety notes

- This is a fictional learning prototype, not a production booking system. No booking is saved.
- Automated tests exercise pure logic; a DOM/React component test suite is not installed. Input-change/result-clearing behavior is reviewed through code inspection and available manual screenshots, but no automated UI regression test was added.
- There is no continuous-integration workflow or recorded fresh-clone installation/test run.
- `@supabase/supabase-js` is present in `package.json` although no application use was found in the reviewed source. This is a dependency-maintenance concern, **not** a demonstrated security vulnerability. Any removal needs separate human approval and full re-verification.
- For all automation, follow `AGENTS.md`: no secret access, production deployment, destructive commands or unapproved dependency changes.
