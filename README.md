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
