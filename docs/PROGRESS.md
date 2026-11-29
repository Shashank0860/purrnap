# CatNap progress

| Phase | Name            | Status                          |
| ----- | --------------- | ------------------------------- |
| 0     | Foundations     | Done                            |
| 1     | The brain       | Done                            |
| 2     | Cats            | Done                            |
| 3     | Napping         | Done                            |
| 4     | Meow (web)      | Done                            |
| 5     | Home sweet home | Implemented; deployment pending |
| 6     | Real meow       | Implemented; Android SDK/APK and device verification pending |
| 7     | Polish          | Not started                     |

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
- Added the CatNap PWA manifest with 192px, 512px and safe-padded maskable cat icons, standalone display metadata, and relative URLs for root or subpath hosting.
- Configured the Vite PWA plugin to generate a versioned Workbox service worker that precaches the app shell, versioned bundles, local fonts and icons, uses an offline navigation fallback, and cleans obsolete caches without runtime-caching external requests or user data.
- Added browser install detection/prompt handling, installed-state detection, fallback install instructions, a subtle offline/return-online indicator, and a user-confirmed update/reload notice.
- Added safe-area viewport and spacing support, status-bar theme color updates, and PWA UI tests. Typecheck and lint pass; 112 tests pass across 18 files; the production build emits the manifest, service worker and 24 precache entries.
- Clean-lockfile lint verification exposed existing React Hooks/compiler diagnostics in three legacy components; reduced-motion initialization was moved to its initial state and documented effect-based form resets were retained, with no visible behavior changes. The preview list no longer uses unnecessary manual memoization.
- Added Capacitor 8 Android integration on `feature/phase-6-android`, retaining the Phase 5 PWA branch changes and existing Dexie database/schema.
- Generated the Android Studio project, Purrnap launcher/adaptive icons and light/dark splash assets; configured edge-to-edge safe areas, theme-aware system-bar icons and Android back handling.
- Added native local-notification scheduling with reconciliation, permission handling, exact-alarm fallback, quiet-hour/lead-time logic, separate sound/silent channels, a bundled gentle chime and a monochrome notification icon.
- Added native calendar/share actions, local JSON backup export sharing, optional action sound/light haptics, Android build scripts, platform-specific tests and `docs/ANDROID.md`.
- Final TypeScript and lint checks pass; all 116 tests pass across 19 files; the GitHub Pages web build and Capacitor-mode build both pass. `npm run cap:sync` copies all assets and seven Capacitor plugins into the generated Android project.
- Attempted `npm run android:build:debug`; it stopped before Gradle because neither `ANDROID_HOME` nor `ANDROID_SDK_ROOT` is set to an Android SDK. No APK was generated and no physical device was available for testing.

## Next

- Install Android Studio, Java 21 and Android SDK Platform 36; run `npm run android:build:debug`, install the APK, and verify notifications, data persistence and back behavior on a device. Then proceed to Phase 7.

## Known issues

- Cooldown preset durations remain estimates; the shared Claude + GPT-OSS quota assumption is still an open blueprint question.
- A browser-based Phase 3 visual audit, including the 390px viewport, was not completed; responsive styling and behavior are covered in source/tests but not visually certified here.
- Web notifications depend on browser permission and an open CatNap tab; use the calendar export for reminders while the app is closed. No 390px browser visual audit was performed for Phase 4.
- Phase 5's production manifest and worker build successfully, and unit tests cover install, offline-state and update UI. A browser-level install/offline CRUD session and a live deployment URL have not been verified yet; deployment remains pending. PWA service-worker registration is enabled for production builds, not the Vite dev server.
- This environment has no Android SDK/SDK path, `adb`, system Gradle command or Java command (the Gradle wrapper is included), so an APK and physical-device behavior could not be verified here. Capacitor project generation and web bundle sync are verified separately.
- Browser IndexedDB and Android WebView IndexedDB use different origins; users must export/import a JSON backup to move local data between web and Android. Android uninstall or clearing app storage removes the local database.
