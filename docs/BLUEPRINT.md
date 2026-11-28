# CatNap — Blueprint & Architecture

*Working title · v0.1 · 28 Nov 2026 · built in Antigravity, planned and reviewed with Claude*

> Every Gmail account is a cat. When an account hits its Antigravity limit, its cat takes a nap. When the limit resets, the cat wakes up and meows at you.

## 1. The idea

**Problem.** I build projects in Antigravity using several Gmail accounts. When one account runs out of quota I switch to another and continue the same chat. I keep forgetting which account comes back when, so I either wait for nothing or switch to an account that is still locked.

**Solution.** A small local-first app. I add my accounts and their plan (Free, Pro or Ultra). When a limit is hit I log it in a couple of taps. The app shows a live countdown for every account and model, tells me which account is ready right now, and sends a notification the moment a limit resets, with the account name in it.

**User stories**

1. I see at a glance which accounts are awake (ready) and which are napping.
2. I can say “I need Claude” and see only the accounts where Claude is available, soonest first.
3. I can log a limit hit in under 5 seconds (estimate) or precisely (the countdown or time Antigravity shows me).
4. I get a notification when a specific account’s model resets.
5. My data stays on my device. No passwords, ever.

## 2. Name, vibe and look

**Name.** CatNap (decided).

**Vibe: simple, silly cat.**

- *Simple:* one main screen does the main job, big tap targets, a few strong colours, no dense tables.
- *Silly:* a cat character and light puns in the microcopy, at most one pun per screen.
- *Rule:* the useful info is always in plain words (“Ready now”, “Back in 4h 12m”). A joke never hides a function.

**The cat metaphor.** One reusable `<Cat state coat plan />` SVG component, built from simple shapes (round head, triangle ears, dot eyes, tiny mouth).

| State | When | Look |
| --- | --- | --- |
| Awake | every model on the account is ready | eyes open, small smile, tail wag |
| Half-awake | some models ready, some not | one eye open, ear twitch |
| Napping | no model is ready | eyes as – –, floating z’s, slow breathing |
| Just woke | for 3 seconds when a reset happens while the app is open | stretch, “!” above the head |

Coats: orange tabby, grey, black, white, calico. Each account picks one so accounts are recognisable at a glance. Plan accessory: Free none, Pro a tiny crown, Ultra crown plus sparkle.

**Design tokens**

| Token | Light | Dark |
| --- | --- | --- |
| Background (cream) | #FFF6E9 | #1F1B2E |
| Ink (text, outlines) | #2B2118 | #F6EDE0 |
| Tabby orange (primary) | #FFA94D | #FFB86B |
| Nose pink (accent) | #FF8FA3 | #FF8FA3 |
| Mint (ready) | #7BD8A6 | #7BD8A6 |
| Lavender (napping) | #B7A8FF | #B7A8FF |
| Hiss red (error) | #FF6B6B | #FF6B6B |

Style: 2.5px ink outlines, 20–28px corner radius, flat fills, hard offset shadow (3px 3px 0 ink) for a sticker feel. Fonts: Fredoka for headings and numbers, Nunito for body text. Motion: slow breathing, floating z’s, a small bounce on wake; everything respects `prefers-reduced-motion`.

**Microcopy**

| Where | Copy |
| --- | --- |
| Empty state | “No cats yet. Adopt your first account.” |
| Add account button | “Adopt a cat” |
| Log limit button | “Nap time” (subtitle: “Log a limit hit”) |
| Ready badge | “Awake, go!” |
| Napping badge | “Naps for 4h 12m” |
| Notification | “Biscuit woke up! Claude is ready on this account.” |
| Bad input | “Hiss! I can’t read that time.” |
| Notifications blocked | “Cats can’t meow until you allow notifications.” |

## 3. Scope

**Must (MVP):** accounts with plan and cat coat; editable model list; log a limit hit in three ways; live countdowns; ready status; “I need” filter; notifications (layered, see §6); local storage; JSON export and import; dark mode; installable PWA.

**Should:** pre-alert before reset (for example 10 minutes), history list, quiet hours, “Switch to” suggestion banner.

**Could:** presets learned from my own history, sounds, easter eggs, Telegram or web push, sync across devices.

**Won’t:** reading quota automatically from Antigravity (there is no official API, and scraping or logging into accounts is a security risk); storing passwords or tokens; Google sign-in; multi-user; a native iOS build unless needed.

## 4. Domain rules (the brain)

**Model groups.** A model group is a set of models that share one quota. The list is editable, because Antigravity changes its models often (one is marked New, another Leaving Soon). Seed, from my free-plan model list: Gemini 4 Hydrogen; Gemini 3.8 Flash; Claude + GPT-OSS (Claude Sonnet 4.6 Thinking, Claude Opus 4.6 Thinking, GPT-OSS 120B). The Claude + GPT-OSS grouping is a guess: the first time one of them locks, check whether the others lock too, and split the group if they do not.

**Plan presets.** An editable table (plan × model group → estimated cooldown), used only for estimates. Seed values come from my own notes and are guesses: Free = both Gemini groups 7 days and Claude + GPT-OSS 5 hours; Pro and Ultra = 5 hours for all. Every account of mine is Free for now, so Free is the default plan and the one to get right first. Pro accounts are reported to get multi-day cooldowns sometimes, so a Pro estimate is shown with a “may be longer” hint.

**Three ways to log a limit hit** (exact beats estimate):

1. **Countdown:** type what Antigravity shows, for example `113h 0m 4s`, `4d 22h` or `3 days, 5 hours`. Reset time = now + duration.
2. **Exact time:** type the date and time from the message, for example `5/21/2026, 5:29:42 PM`. Antigravity uses month/day/year, so that is the default reading. The app always echoes the result in long form (“Thu 21 May 2026, 5:29 PM”) so I can sanity-check it.
3. **Estimate:** one tap, uses the plan preset, saved as `estimate` and marked with ✱. I can upgrade it to an exact time later.

**Status rules**

- A model is **ready** if there is no active cooldown for that account and model, or if now ≥ resetAt. Status is derived, never stored.
- An account is **awake** if all models are ready, **half-awake** if some are, **napping** if none are.
- “It came back early” sets the cooldown to cleared. Any cooldown can be edited.
- “All models” is a quick chip, because hitting a limit often affects several models at once.

**Sorting and filtering.** Awake accounts first, then by soonest wake-up, then by nickname. With “I need Claude” selected: accounts where Claude is ready first, then napping ones by soonest Claude reset. A banner suggests the account that has the selected model ready and the most other models ready too.

**Time.** Store epoch milliseconds, render in the device time zone, and inject a `Clock` so tests and the dev panel can time-travel.

## 5. Screens

1. **Home (“Cat Café”).** Next-wake-up banner. “I need” chips (one per model group). Sections “Awake now” and “Napping”. Each account card shows the cat, nickname, plan badge, and one chip per model (ready, or a live countdown). A floating “Adopt a cat” button.
2. **Nap time (bottom sheet).** Account, model chips (with “All”), three input tabs (Countdown, Exact time, Not sure), and a live preview: “Wakes up Tue 2 Dec, 6:42 PM (in 4d 22h)”. An optional “hit it earlier” row (now, 10 min ago, 30 min ago, 1 h ago) for the estimate tab.
3. **Account detail.** Big cat, plan toggle, per-model rows with status, history of cooldowns, edit, archive, delete.
4. **Adopt a cat (sheet).** Nickname, optional email label, plan, coat colour.
5. **Settings.** Notification permission and a test button, lead time, quiet hours, plan presets, model list, theme, export and import, reset data.
6. **History (later).** Past cooldowns, and observed average cooldown per plan and model.

## 6. Architecture

**Stack**

| Area | Choice | Why |
| --- | --- | --- |
| App | React + TypeScript + Vite | fast to build, Antigravity handles it well |
| Styling | Tailwind CSS + CSS variables for tokens | quick and easy to theme |
| State | Zustand | tiny and simple |
| Storage | IndexedDB via Dexie, versioned schema | offline, structured, easy to export |
| Dates | date-fns plus Intl | small, no heavy libraries |
| Tests | Vitest and React Testing Library (Playwright later) | the domain logic gets tested first |
| PWA | vite-plugin-pwa | installable and offline |
| Native wrapper | Capacitor (Android) | one codebase, real scheduled local notifications |
| Hosting | GitHub Pages or Vercel | simple |

No backend in v1.

**Layers**

```
UI            React screens, Cat, sheets
  |  reads and dispatches
State         Zustand stores
  |  calls
Domain        pure TypeScript: duration, resetCalc, status, presets, sorting
  |           (no React, no browser APIs, fully unit-tested)
Services      Storage | Scheduler | Clock        <- interfaces
  |
Adapters      Dexie | Web, Calendar, Capacitor | SystemClock, FakeClock
```

Rule: the domain layer never imports from the UI or the services. Adapters sit behind interfaces so they can be swapped without touching the screens.

**Notifications (layered, because a closed web page cannot reliably wake itself)**

- **Layer 1, web (Phase 4):** in-app banner plus browser notification while the app is running, and an “Add to calendar” button (`.ics` download and Google Calendar link). The calendar reminder is the zero-backend way to get an alert even when the app is closed.
- **Layer 2, Android (Phase 6):** Capacitor local notifications scheduled at the exact reset time. Works with the app closed and offline.
- **Layer 3, stretch:** server push or a Telegram bot from a tiny scheduled worker.

`NotificationScheduler` interface: `requestPermission()`, `getPermissionState()`, `schedule(cooldown)`, `cancel(cooldownId)`, `reconcileAll(cooldowns)`. Reconcile on app start and on resume: recreate anything missing and cancel anything stale, so the system heals itself. The notification ID is derived from the cooldown ID.

**Folder structure**

```
catnap/
  src/
    app/              routes, providers
    components/       Cat, AccountCard, ModelChip, Countdown, BottomSheet
    features/         accounts, cooldowns, settings, history
    domain/           types, duration, resetCalc, status, presets, sorting
    services/
      storage/        Dexie adapter
      notifications/  scheduler interface, web, calendar (.ics), capacitor
      clock/          SystemClock, FakeClock
    store/
    styles/           tokens.css
    assets/cats/      SVG parts
  tests/
  docs/               BLUEPRINT.md, PROGRESS.md, DECISIONS.md
  capacitor.config.ts (Phase 6)
```

## 7. Data model

```ts
type Plan = 'free' | 'pro' | 'ultra';
type Coat = 'tabby' | 'grey' | 'black' | 'white' | 'calico';

interface Account {
  id: string;
  nickname: string;          // 'Biscuit'
  emailLabel?: string;       // label only, never credentials
  plan: Plan;
  coat: Coat;
  archived: boolean;
  createdAt: number;         // epoch ms
}

interface ModelGroup {       // models that share one quota
  id: string;
  name: string;              // 'Claude + GPT-OSS', 'Gemini 3.8 Flash', ...
  models: string[];          // display names inside the group
  sortOrder: number;
  hidden: boolean;           // hide a group when its models are retired
}

interface PlanPreset {       // estimates only
  plan: Plan;
  modelGroupId: string;
  cooldownMs: number;
}

interface Cooldown {
  id: string;
  accountId: string;
  modelGroupId: string;
  hitAt: number;
  resetAt: number;
  precision: 'exact' | 'countdown' | 'estimate';
  state: 'active' | 'cleared';
  note?: string;
}

interface Settings {
  notifyLeadMs: number;      // 0 = at reset time
  quietHours?: { fromMin: number; toMin: number };
  theme: 'system' | 'light' | 'dark';
  sound: boolean;
}
```

## 8. Build plan

One phase per Antigravity prompt (big phases get split). A phase is finished only when every “Done when” item passes.

| # | Phase | What gets built | Done when |
| --- | --- | --- | --- |
| 0 | Foundations | Vite, React, TypeScript, Tailwind, tokens, lint, Vitest, folders, docs | `dev`, `test`, `lint`, `build` all pass; a token swatch page renders in light and dark |
| 1 | The brain | domain types, duration and time parsing, reset calculation, status, presets, sorting, Clock | every case in §10 passes; domain imports nothing from UI or services |
| 2 | Cats | Dexie storage, accounts CRUD, Cat component, Home screen | add, edit, archive and delete accounts; data survives refresh; all four cat states visible |
| 3 | Napping | Nap time sheet, three log modes, live countdowns, “I need” filter, sorting | all three modes work; countdown ticks; account flips to awake at zero without a refresh |
| 4 | Meow (web) | scheduler interface, web notifications, calendar export, settings, export and import | test notification fires; cancelled when a cooldown is deleted or cleared; `.ics` opens in a calendar app |
| 5 | Home sweet home | PWA manifest, offline, deploy | installs on the phone, loads offline, live URL works |
| 6 | Real meow | Capacitor Android, native local notifications, permission and exact-alarm flows | notification fires with the app closed and screen off; survives a reboot |
| 7 | Polish | sounds, animations, onboarding, accessibility, easter eggs | reduced-motion respected, text contrast passes, keyboard navigation works |

## 9. How we work

**The loop**

1. Claude writes the Antigravity prompt for the next phase.
2. I paste it into Antigravity.
3. I bring back: Antigravity’s final summary; the output of `npm run lint && npm test && npm run build`; screenshots of the screens touched (desktop width and phone width); any errors.
4. Claude checks it against the phase’s “Done when” list and answers **Pass** or a numbered **Fix list**. The fix list becomes the next prompt.
5. Only after a Pass do we move to the next phase.

**Prompt template.** Every prompt has the same parts:

- **Context:** read `docs/BLUEPRINT.md` (named sections) and `docs/PROGRESS.md` first.
- **Task:** what to build, in plain steps.
- **Constraints:** fixed stack, no new dependencies without asking, no backend, only touch the listed files.
- **Acceptance criteria:** copied from the phase.
- **Don’t:** a short list of things that tempt it to over-build.
- **Report back:** files changed, commands run with results, deviations from the blueprint, open questions.
- **Last step:** update `docs/PROGRESS.md` (done, next, known issues).

**Account-switch safety.** Because I rotate Gmail accounts mid-chat, the repo is the memory: `BLUEPRINT.md` is the plan and `PROGRESS.md` is where we are. If Antigravity seems lost after a switch, tell it: “Read docs/BLUEPRINT.md and docs/PROGRESS.md, then continue from the next item.”

## 10. Test plan

**Duration parser** (input → expected milliseconds)

| Input | Expected |
| --- | --- |
| `5h` | 18,000,000 |
| `45m` | 2,700,000 |
| `90s` | 90,000 |
| `1d` | 86,400,000 |
| `2H 30M` (case-insensitive) | 9,000,000 |
| `4d 22h` | 424,800,000 |
| `3 days, 5 hours` | 277,200,000 |
| `113h0m4s` | 406,804,000 |
| `5` (no unit) | error |
| `0h`, `-5h`, `abc`, empty | error |

**Exact-time parser**

- `5/21/2026, 5:29:42 PM` → 21 May 2026, 17:29:42 in the device time zone.
- `21/05/2026 17:29` → 21 May 2026, 17:29 (the first number is greater than 12, so it is read as day/month).
- `5/6/2026, 9:00 AM` → read as month/day (5 June 2026); the long-form echo makes that visible.
- A time in the past → error with the cat message.

**Status and sorting**

- No cooldown → ready.
- resetAt equals now → ready. resetAt is now + 1 ms → napping.
- Three models: 3 ready → awake; 1 ready → half-awake; 0 ready → napping.
- Sorting: awake first, then soonest wake-up, then nickname.
- “I need Claude”: Claude-ready accounts first, then napping ones by soonest Claude reset.
- Estimate: Free + Gemini 4 Hydrogen uses the 7-day preset counted from hitAt.

**Scheduler (with a FakeScheduler)**

- Logging schedules exactly one notification.
- Delete, clear early or archive cancels it. Editing reschedules it.
- After a simulated app restart, `reconcileAll` recreates missing ones and removes stale ones.

**Manual checklist (phone)**

- Permission-denied path shows the cat message and how to fix it.
- Test notification at +30 seconds, with the app open, in the background, closed, and with the screen off.
- After a reboot. With battery saver on. After a time zone change. Offline.
- Export, wipe data, import: everything comes back.

**Dev panel** (hidden, opens by tapping the cat 7 times): schedule a test notification in 30 seconds; fast-forward the clock by +1 h or +1 d; clear all data.

## 11. Risks and decisions

| Risk | Mitigation |
| --- | --- |
| Antigravity limits change, or differ from what is advertised | presets are editable; the exact time always wins; later, learn from my own history |
| Closed web apps cannot notify reliably | layered notifications, calendar fallback, native in Phase 6 |
| Local data can be wiped (browser or WebView) | JSON export and import, plus a backup reminder |
| Android battery and exact-alarm limits | request the permission, explain it in the app, test with battery saver |
| Antigravity over-builds or drifts | one phase per prompt, strict constraints, acceptance checklist, PROGRESS.md |
| Privacy | nickname and an optional email label only; no passwords, no tokens, no analytics |

**Decisions so far:** local-first with no backend; manual logging with an estimate shortcut; React plus Capacitor; layered notifications; the cat metaphor (one account = one cat); Android is the target phone; the name is CatNap; every account is on the Free plan for now.

**Open questions**

1. Do Claude Sonnet 4.6, Claude Opus 4.6 and GPT-OSS 120B share one quota? Test it the first time one of them locks.
2. What do the ⓘ notices on the Claude and GPT-OSS models say, and what sits behind the arrow next to Gemini 4 Hydrogen (extra variants with their own quota)?
