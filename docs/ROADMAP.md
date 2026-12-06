# FIT Events — Session Roadmap

Each session ends with a tag. Build only what the current session lists. "Checkpoints" are commit-sized steps that double as live-demo stops.

---

## S0 — Project setup (before Session 1, done by the lecturer)
- RN 0.87.1 TypeScript project, runs on Android emulator and iOS simulator.
- `src/` structure from CLAUDE.md, path alias `@/` → `src/`.
- ESLint + Prettier, `yarn typecheck`, husky + lint-staged pre-commit.
- `src/theme` (colors light/dark, spacing, typography, radius).
- README with setup steps for Windows/macOS students.
- Tag: `s0-setup`

## S1 — Foundations: first screens
Checkpoints:
1. Static `EventCard` component (image, category tag, title, date · venue) with hardcoded data.
2. `HomeScreen` rendering 5 hardcoded events with `ScrollView`, Flexbox layout.
3. `EventDetailScreen` (static) — not navigable yet, rendered by temporarily switching `App.tsx`.
4. Shared `Tag` and `Button` atoms.
- Lab: students build the detail screen from a screenshot.
- Tag: `s1-end`

## S2 — Components, structure, navigation
Checkpoints:
1. Refactor into `features/events/{screens,components}`; atoms in `src/components`.
2. Bottom tabs (Home, Bookmarks, Profile) + Home stack (Home → EventDetail) with typed params.
3. `FlatList` with mock data from `features/events/mockEvents.ts`, `keyExtractor`, empty state.
4. Category filter chips + search input (local filtering).
5. Accessibility pass (roles, labels, hit slop), `Platform.select` example.
- Tag: `s2-end`

## S3 — State and data
Checkpoints:
1. `mock-server/` with json-server + `db.json` (≥ 20 events), `yarn mock`.
2. Redux store; RTK Query `eventsApi` (`getEvents`, `getEventById`) replacing mock data.
3. Loading / error-with-retry / empty states; pull-to-refresh.
4. `bookmarks` slice; persist to MMKV (Redux-Saga); Bookmarks tab works offline.
5. Small `ThemeContext` (light/dark toggle) to contrast Context vs Redux.
- Branch `s3-saga-demo`: the same "load events" flow implemented with Redux-Saga for comparison. Not merged.
- Tag: `s3-end`

## S4 — Native, device, environments, security
Built on branch `s4-native` (auth was done earlier, on branch `s4`).

Checkpoints:
1. Environments: react-native-config, `.env.dev|qa|uat|prod` (+ `.env.example`), Android flavors `dev|qa|uat|prod`, iOS schemes `FITEvents-Dev|QA|UAT|Prod`. App name and ID suffix per env (prod has no suffix). `yarn android:<env>` / `yarn ios:<env>`.
2. Auth (done earlier, on branch `s4`): DummyJSON sign in (`emilys` / `emilyspass`), RTK Query login mutation driven by a Redux-Saga flow, AuthStack, tokens in Keychain, logout.
3. Deep link `fitevents://event/<id>` opens Event Detail through React Navigation `linking`, from cold start and while running. When signed out, the link is kept and opened after login.
4. QR scanner tab (react-native-camera-kit + react-native-permissions): granted / denied / blocked → open Settings. Scanned `fitevents://event/<id>` links reuse the deep link config (`useLinkTo`). `yarn mock:qr <eventId>` prints the QR code.
5. Local reminder (react-native-notify-kit): a bookmarked event can schedule a notification 30 min before it starts (inexact alarm on Android). Tapping it opens the event through the deep link handling. Removing the bookmark cancels the reminder.
6. patch-package demo: one documented patch in `patches/` (react-native-permissions → `BaseReactPackage`), applied by `postinstall`.
- Dropped from the original plan: registrations (`POST /registrations`, My Registrations) and check-in against a registration.
- Lab: a Share button on Event Detail that shares `fitevents://event/<id>`, including an unknown event id.
- Tag: `s4-end`

## S5 — Quality: testing, performance, memory
Built on branch `s5`.

Checkpoints:
1. React Native Testing Library 14.1.0 (with `test-renderer` 1.2.0, matching React 19.2) and a shared `renderWithProviders` helper (fresh Redux store without sagas, `ThemeProvider`). The existing `react-test-renderer` tests stay as they were.
2. Jest unit tests: `getErrorMessage`, the sign-in validation rules, event filter logic, and the bookmarks and auth reducers.
3. RNTL tests: `EventCard` (renders, bookmark press dispatches the toggle), `HomeScreen` with mocked RTK Query states (loading, error with retry, empty, data), Sign In validation errors.
4. Maestro flow `e2e/flows/bookmark.yaml` for `com.fitevents.dev`: sign in → open the first event → bookmark → verify in the Bookmarks tab. `yarn e2e` and README instructions, including installing the Maestro CLI. Verified on the iOS Simulator and the Android emulator.
5. Performance: `docs/PROFILING.md` (React Native DevTools steps for the demo). Home switches to FlashList 2.3.3 (New Architecture only, JS only). The profiler justified one memoisation: `React.memo` on `EventCard` with a stable `onPress`. Measured results are in the guide.
- Tag: `s5-end`

Branch `s5-leak-demo` (from `s5-end`, never merged into `main`): `LiveUpdatesScreen` with an uncleared interval, listener and module-level cache (intentionally leaky) + full-resolution image list. The fix is a follow-up commit on the same branch so before and after can be compared. `docs/MEMORY_DEMO.md` has the heap snapshot steps.

## S6 — Shipping
Built on branch `s6`. `docs/RELEASE.md` is the step-by-step release checklist, including everything that needs an Apple, Google or Sentry account.

Checkpoints:
1. Versioning: semver `versionName` / `MARKETING_VERSION`, an always-increasing build number (`versionCode` / `CURRENT_PROJECT_VERSION`) shared by both platforms and all environments. `yarn version:bump <major|minor|patch|build>` (`scripts/version.js`) updates `build.gradle`, `project.pbxproj` and `package.json` together.
2. Icons and splash per environment: `yarn icons` (`scripts/icons.js`, sharp 0.35.5) draws the icon from one SVG layout; dev, qa and uat carry an orange, blue or purple band. Android flavor `mipmap-*` overrides plus an adaptive icon and the Android 12+ system splash; iOS `AppIcon-*` sets and `LaunchScreen-*` storyboards picked per build configuration. No splash library.
3. Android release: `targetSdk` 36 meets Google Play's requirement, 16 KB page-size alignment checked on every 64-bit `.so`, upload keystore documented. `./gradlew bundleProdRelease` / `assembleProdRelease` sign with a local `android/keystore.properties` (never committed).
4. iOS release: the `FITEvents-Prod` scheme archives `Release-Prod` (checked with an unsigned `xcodebuild archive`); `ITSAppUsesNonExemptEncryption` is `false`. Signing in Xcode is documented.
5. GitHub Actions: `ci.yml` (lint, typecheck, test on every PR and push to `main`) and `release.yml` (on `v*` tags: checks the secrets and the tag against the version, builds the prodRelease AAB with a base64 keystore from secrets, refuses a debug-signed bundle, uploads it as an artifact).
6. Fastlane 2.242.0 (own `fastlane/Gemfile`, Ruby 3.2+): `android beta` (Play internal track, optionally from an existing AAB) and `ios beta` (TestFlight), secrets from environment variables only.
7. Crash reporting: Sentry (`@sentry/react-native` 8.36.0) for prod and uat only (enabled by `SENTRY_DSN` in the `.env` file). Release builds upload the Hermes source map when `SENTRY_AUTH_TOKEN` is set; `release.yml` requires it. A debug-only Test crash button on Profile.
- Tag: `s6-end`
