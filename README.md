# iTrike mobile apps

Two separately installable Expo SDK 58 apps sharing one codebase for API, auth and realtime.

| Workspace | App name | Bundle ID | Who signs in | Theme |
|---|---|---|---|---|
| `apps/customer` | iTrike | `ph.itrike.customer` | `PASSENGER` only | Daylight |
| `apps/rider` | iTrike Rider | `ph.itrike.rider` | `DRIVER` only | Midnight Slate (dark) |
| `packages/shared` | — | — | API client, device fingerprint, secure token storage, Echo/Reverb, auth store, brand tokens | — |

Each app calls `configureITrike()` in `src/setup.ts`. The auth store rejects accounts whose role belongs to the other app (`WrongAppError`), and each app keeps its own token in SecureStore.

Only the rider app has background location, a foreground location service and MMKV (offline trip event queue). The customer app asks for foreground location and the camera (QR scanning) only.

## Commands (from this folder)

```powershell
npm install                 # once; installs all workspaces
npm run customer            # Metro for the passenger app
npm run rider               # Metro for the driver app
npm run android:customer    # development build on a device/emulator
npm run android:rider
npm run typecheck           # both apps
npm run lint                # ESLint, both apps
npm test                    # Jest unit tests
```

Each app reads its own `.env` (copy `.env.example`): `EXPO_PUBLIC_API_URL` must be your PC's LAN IP when testing on a phone, for example `http://192.168.0.238:8001/api/v1`.

Add a dependency to one app with `npx expo install <pkg>` run inside that app's folder. Put code both apps need in `packages/shared/src` and export it from `index.ts`.

## How tests run

Every push and pull request runs `.github/workflows/checks.yml` on GitHub:

| Check (job name) | What it runs | Run it yourself |
|---|---|---|
| **Typecheck and lint** | TypeScript and ESLint for both apps | `npm run typecheck`, `npm run lint` |
| **Unit tests (Jest)** | the tests in `__tests__` folders: phone numbers, fare discounts, error messages, languages | `npm test` |

- Unit tests are for plain logic, not screens. Put a new one next to the code in a `__tests__`
  folder as `something.test.ts`, with `/// <reference types="jest" />` on the first line.
- The tap-through tests in `e2e/` (Maestro) need two Android emulators and the local backend, so
  they run on a PC, not on GitHub. See `e2e/README.md`.
- Protect `main` so a pull request can only merge when **Typecheck and lint** and
  **Unit tests (Jest)** are green (Settings → Branches → rule for `main` →
  "Require status checks to pass").

## Releases and the update popup (Task 9.7)

Pushing a version tag builds both APKs on GitHub Actions (`.github/workflows/build-android-apk.yml`), publishes them on a GitHub Release and tells the backend:

```powershell
git tag v1.2.3
git push origin v1.2.3
```

- The tag sets the version: `v1.2.3` becomes version 1.2.3 and Android versionCode 10203 (`scripts/set-app-version.mjs`). Each part goes up to 99. Keep app.json's `version` at the last released version.
- The APKs are named `itrike-customer-v1.2.3.apk` and `itrike-rider-v1.2.3.apk`; the backend uses the name to tell the apps apart.
- Both apps check `GET /api/v1/app/version-check` on launch and when they return to the foreground, and show `AppUpdateModal` when a newer release is out. A forced update hides "Later" and locks the app until it is installed.
- Mark a release as forced in the portal (System > App releases), or put `[force-update]` in the release notes before the workflow finishes.
- The workflow needs repository secrets (release keystore and passwords, the backend webhook URL and secret) and the `EXPO_PUBLIC_*` variables; the list is at the top of the workflow file. Keep the same keystore forever: Android refuses an update signed with another key.
- In Expo Go and the web preview the popup uses app.json's version, so a release above 1.0.0 shows it there too.
- Google Play and App Store builds use the `store` profile in `eas.json`; how to build, sign and list them is in `docs/STORE_RELEASE.md` (Phase 41).

## Staging builds (Phase 31.3)

Builds of both apps that talk to the staging server (`itrike-backend/docs/STAGING.md`), for
testers and the outside security test.

- Push to the `staging` branch, or run **Actions > Build staging APKs** by hand. Download the APKs
  from the run's artifacts (`.github/workflows/build-staging-apk.yml`). They are not published as
  a release, and the backend is not told.
- Each is called "iPasada Staging" / "iPasada Rider Staging", with `.staging` after its package
  name (`scripts/set-app-variant.mjs`), so it installs next to the real app.
- A STAGING ribbon sits in the top-right corner of every screen (`EXPO_PUBLIC_APP_VARIANT=staging`).
  Staging builds never show the update popup.
- The workflow needs the `STAGING_API_URL` and `STAGING_REVERB_*` repository variables (listed at
  the top of the workflow) and refuses an API address without "staging" in it.
- To see the ribbon locally: set `EXPO_PUBLIC_APP_VARIANT=staging` before `npx expo start`.
- Before a launch, run the real-phone checks in `docs/PHONE_CHECKS.md` with these builds.

## Push notifications

Android only, and only in builds made with a Firebase file. Setup: `docs/PUSH_SETUP.md`. The code is
in `packages/shared/src/push`; `scripts/push-config.js` switches it on.

## Crash reports

Both apps send crashes and unhandled errors to Sentry when the build has a DSN.

- Make two Sentry projects (React Native): one per app. In GitHub, set the repository variables
  `SENTRY_DSN_CUSTOMER` and `SENTRY_DSN_RIDER`. Staging builds use the same projects, with the
  environment set to `staging`.
- For readable stack traces, also set the secret `SENTRY_AUTH_TOKEN` and the variables
  `SENTRY_ORG`, `SENTRY_PROJECT_CUSTOMER` and `SENTRY_PROJECT_RIDER`. Without a token the build
  skips the source map upload.
- Each report carries the app, its version and the driver's town. Names, phone numbers,
  coordinates, request bodies, query strings and the device name are removed on the phone first
  (`packages/shared/src/services/errorScrub.ts`). Development builds never report.
