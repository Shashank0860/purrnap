# Decisions

- 2026-11-28 — Kept the supplied blueprint content unchanged and moved it to `docs/BLUEPRINT.md`; this matches the documented repository structure and future prompt convention.
- 2026-11-28 — Used the current Tailwind CSS v4 Vite plugin and CSS-first `@theme inline` token aliases; this is Tailwind's current Vite setup and keeps light/dark CSS variables as the source of truth.
- 2026-11-28 — Used TypeScript 5.9 instead of the Vite template's TypeScript 7 selection because the current typescript-eslint peer range excludes TypeScript 7.
- 2026-11-28 — Used flat ESLint config with typescript-eslint, React Hooks and React Refresh rules; this fits current ESLint and the Vite React template.
- 2026-11-28 — Set the typecheck script to `tsc --noEmit` and made the root tsconfig include the app; this provides the requested direct project check.
- 2026-11-28 — The System theme leaves `data-theme` unset and follows `prefers-color-scheme`; explicit selections set `data-theme` on `<html>` without persistence, per Phase 0 scope.
- 2026-11-28 — Used CSS variables for all card and button shadows; the ink token changes correctly with the selected theme.
