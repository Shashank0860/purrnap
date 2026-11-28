# CatNap progress

| Phase | Name            | Status      |
| ----- | --------------- | ----------- |
| 0     | Foundations     | Done        |
| 1     | The brain       | Done        |
| 2     | Cats            | Done        |
| 3     | Napping         | Done        |
| 4     | Meow (web)      | Done        |
| 5     | Home sweet home | Next        |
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
- Added the shared responsive CatNap navigation shell, account detail view, model-group and plan-estimate editing, notification preferences, validated JSON backup import/export, and confirmed local reset.
- Added browser notification permission/test flows and an in-tab scheduler that reconciles active cooldowns on startup, focus and visibility changes; added quiet-hour and lead-time handling.
- Added downloadable `.ics` reminders and Google Calendar event links for active cooldowns, plus the in-app wake banner.
- Updated local font imports to Fredoka and Nunito Latin subsets only; added Phase 4 service and storage coverage. All 108 tests pass across 17 files; typecheck, lint and production build pass.

## Next

- Phase 5: Home sweet home — add the installable PWA manifest, offline support and deployment setup.

## Known issues

- Cooldown preset durations remain estimates; the shared Claude + GPT-OSS quota assumption is still an open blueprint question.
- A browser-based Phase 3 visual audit, including the 390px viewport, was not completed; responsive styling and behavior are covered in source/tests but not visually certified here.
- Web notifications depend on browser permission and an open CatNap tab; use the calendar export for reminders while the app is closed. No 390px browser visual audit was performed for Phase 4.
