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
```

Each app reads its own `.env` (copy `.env.example`): `EXPO_PUBLIC_API_URL` must be your PC's LAN IP when testing on a phone, for example `http://192.168.0.238:8001/api/v1`.

Add a dependency to one app with `npx expo install <pkg>` run inside that app's folder. Put code both apps need in `packages/shared/src` and export it from `index.ts`.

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
