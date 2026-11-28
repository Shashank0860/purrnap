# CatNap progress

| Phase | Name            | Status      |
| ----- | --------------- | ----------- |
| 0     | Foundations     | Done        |
| 1     | The brain       | Done        |
| 2     | Cats            | Done        |
| 3     | Napping         | Done        |
| 4     | Meow (web)      | Next        |
| 5     | Home sweet home | Not started |
| 6     | Real meow       | Not started |
| 7     | Polish          | Not started |

## Done

- Scaffolded Vite, React and strict TypeScript with Tailwind CSS, local fonts, linting, formatting and Vitest.
- Added the Phase 0 responsive token swatch page and its CatNap heading smoke test.
- Visually checked system dark, forced light and the 390px layout; both themes render and the palette wraps to two columns on mobile.
- Added the planned source folders and project decision log.
- Confirmed `npm run typecheck`, `npm run lint`, `npm test` and `npm run build` all pass.
- Implemented pure domain types, duration/exact-time parsing, cooldown calculations, preset defaults, status, and account sorting.
- Added `Clock`, `SystemClock`, and `FakeClock`; enforced domain import/global/time restrictions through ESLint.
- Added domain and clock tests; all 48 tests pass with fixed test times.
- Added versioned Dexie storage for accounts, model groups, plan presets and settings, with idempotent default seeding.
- Added a Zustand store connected to the storage interface, persistence-backed account create/edit/archive/recover/delete flows, and persisted theme selection.
- Added the reusable four-state, five-coat Cat SVG and plan accessories, responsive Cat Café home screen, account cards and account dialog.
- Added storage, store, component and account-flow coverage; all 90 tests pass across 14 files, with typecheck, lint and production build passing.
- Added Dexie schema version 2 for cooldowns with a tested version 1 upgrade that preserves existing accounts and customized settings.
- Added persistence-backed cooldown logging in Countdown, Exact time and Estimate modes, including optional notes, “All models,” validation, preview and save confirmation.
- Added live model countdowns, reset-time labels, early clear, edit/delete history, the “I need” filter and ready-account suggestion.
- Added reset-boundary status refresh and the three-second just-woke visual state while keeping second-by-second updates local to countdown components.
- Added storage migration, cooldown CRUD, store synchronization, mode validation, countdown ticking, need-filter ordering and wake-transition tests; 105 tests pass across 16 files, with typecheck, lint and production build passing.

## Next

- Phase 4: Meow (web) — add the notification scheduler, browser notifications, calendar export and settings.

## Known issues

- Cooldown preset durations remain estimates; the shared Claude + GPT-OSS quota assumption is still an open blueprint question.
- A browser-based Phase 3 visual audit, including the 390px viewport, was not completed; responsive styling and behavior are covered in source/tests but not visually certified here.
