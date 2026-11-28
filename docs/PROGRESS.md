# CatNap progress

| Phase | Name            | Status      |
| ----- | --------------- | ----------- |
| 0     | Foundations     | Done        |
| 1     | The brain       | Done        |
| 2     | Cats            | Next        |
| 3     | Napping         | Not started |
| 4     | Meow (web)      | Not started |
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

## Next

- Phase 2: Cats — add storage, account CRUD, the Cat component, and the Home screen.

## Known issues

- Cooldown preset durations remain estimates; the shared Claude + GPT-OSS quota assumption is still an open blueprint question.
