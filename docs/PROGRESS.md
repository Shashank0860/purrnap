# CatNap progress

| Phase | Name            | Status                          |
| ----- | --------------- | ------------------------------- |
| 0     | Foundations     | Done                            |
| 1     | The brain       | Done                            |
| 2     | Cats            | Done                            |
| 3     | Napping         | Done                            |
| 4     | Meow (web)      | Done                            |
| 5     | Home sweet home | Implemented; deployment pending |
| 6     | Real meow       | Implemented; APK/device verification pending (JDK, SDK Platform 36, Gradle download) |
| 7     | Polish          | Done                            |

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
- Earlier `npm run android:build:debug` attempt stopped before Gradle because `ANDROID_HOME` and `ANDROID_SDK_ROOT` were unset in that process. The subsequent final-release audit found the SDK and authorized phone, then stopped at a timed-out Gradle distribution download; SDK Platform 36 and a compatible JDK also remain prerequisites. No APK was generated.
- Added a short, three-step first-launch guide, with Skip/Continue/Start actions, local completion persistence, legacy-install migration, and a Settings entry to revisit it.
- Added reusable modal keyboard handling for initial focus, Tab trapping, Escape, and focus restoration to the onboarding, account, and cooldown dialogs.
- Refined Cat motion with gentle blinking, tail movement, ear twitching, breathing, floating sleep marks, and a one-shot wake bounce; reduced-motion mode removes the movement while retaining each state illustration.
- Completed optional action feedback with a short original synthesized Web Audio chime, duplicate/overlap protection, graceful audio fallback, optional Android-only light haptics, and a wake-up confirmation; startup remains silent.
- Refined visible focus and touch targets, modal semantics, model-list/status labeling, and small feedback transitions while retaining the existing token-based visual design.
- Added onboarding, legacy settings migration, Cat motion and feedback tests; `npm run typecheck`, `npm run lint`, `npm test` (122 tests across 21 files), `npm run build`, and `npm run cap:sync` pass.
- Browser checked at 390px: no horizontal overflow; Settings and onboarding fit the viewport, both bundled fonts load, System/Light/Dark switch the expected CSS palette, and onboarding closes with Escape. Restored the prior Light setting. Also checked the responsive app at the browser's default desktop width.
- No new dependencies were added in Phase 7. Native haptics and Android packaging were not device-tested.
- Release audit branch `release/final-preparation` is based on `5fc27cce` (`Phase 7: polish`); history confirms that commit includes Phase 6 (`9fe8ebb`), the Phase 5 merge (`82c404d`), and the current `master` ancestor (`ea60d61`). No merge or rewrite was needed.
- Fixed cooldown-form errors that stayed stale after changing the input; Account details now refresh status at reset boundaries and app resume without a full-screen one-second timer; editing retained cooldown history now works for archived accounts and hidden/retired groups.
- Unified reminder selection: archived accounts, hidden groups, cleared cooldowns and superseded active cooldowns do not create notifications; ties follow the domain's latest-hit/latest-reset ordering. Added service tests for those cases.
- Corrected the Android Gradle wrapper runner to execute from `android/`, added a guarded release APK task driven by shell environment signing variables, and documented SDK/JDK/ADB, boot restore receiver, exact-alarm fallback and signing setup in `docs/ANDROID.md`.
- Final release-preparation checks: `npm run typecheck`, `npm run lint`, `npm test` (126 tests across 23 files), `npm run build`, and `npm run cap:sync` pass. No debug or release APK was generated during that preparation run.
- Isolated the app smoke test from shared IndexedDB initialization so Vitest's parallel file execution does not race the Home screen's database cleanup; the complete 126-test suite passes.
- Rechecked Android release environment: ADB sees authorized device `3083165516000BY`; Build Tools 36.0.0 and SDK Platform 37.0 are installed, but the project requires SDK Platform 36. Android Studio supplies Java 25, incompatible with the pinned Gradle 8.14.3, and the wrapper distribution download timed out. Capacitor sync passed, but no APK exists and no device installation/test was performed.

## Next

- Restore access to `services.gradle.org` (or its official distribution mirror), install Android SDK Platform 36, and configure JDK 21 while retaining the pinned Gradle/AGP versions. Then build the debug APK, install and test it on the authorized phone, and resolve any release-blocking issues. Only after debug device testing, configure a private signing key using the environment variables documented in `docs/ANDROID.md`, build the signed release APK, and verify it. Do not merge into `master` or deploy until release review is complete.

## Known issues

- Cooldown preset durations remain estimates; the shared Claude + GPT-OSS quota assumption is still an open blueprint question.
- The 390px browser check covered the app shell, Settings and onboarding; a complete visual audit of every screen and an offline PWA CRUD session remain outstanding.
- Web notifications depend on browser permission and an open CatNap tab; use the calendar export for reminders while the app is closed. A live deployed URL has not been checked; deployment remains pending. PWA service-worker registration is enabled for production builds, not the Vite dev server.
- Android SDK/ADB are present and the phone is authorized, but SDK Platform 36 is missing; only Java 25 is installed, which is incompatible with the pinned Gradle 8.14.3, and the Gradle distribution host timed out. No APK or device behavior is verified. No release keystore is configured.
- Browser IndexedDB and Android WebView IndexedDB use different origins; users must export/import a JSON backup to move local data between web and Android. Android uninstall or clearing app storage removes the local database.
- The blueprint and most web UI call the product “CatNap”; the PWA manifest and Android display name use “Purrnap”. I left both names unchanged to avoid overriding the blueprint's explicit naming decision; confirm the intended release display name before store publication.
