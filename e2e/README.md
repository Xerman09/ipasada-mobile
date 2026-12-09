# Tap-through tests (Maestro)

These flows drive the real Android apps the way a person would, by the words on screen.

| Flow | What it does |
|---|---|
| `rider/go-online.yaml` | Signs in, turns the shift on, takes the pre-shift selfie and joins the queue at `TERMINAL` |
| `passenger/book-cancel-rebook.yaml` | Signs in, books an iRide, cancels it, books again |
| `rider/accept-and-drive.yaml` | Accepts the offer, "I've arrived", types the boarding PIN, drops off, finishes |
| `passenger/rate.yaml` | Gives the finished ride 5 stars |
| `common/sign-in.yaml` | Shared sign-in, including the device code the local server shows on screen |

`run-trip.sh` runs all four in order on two emulators, one per app, as one trip.

## Running them

1. Install [Maestro](https://maestro.mobile.dev) and start two Android emulators.
2. Start the backend with demo data (`php artisan migrate:fresh --seed`, then
   `php artisan db:seed --class=DemoDataSeeder`), plus `php artisan serve` and
   `php artisan reverb:start`.
3. Install the debug build of each app on its emulator (`npm run android:customer`,
   `npm run android:rider`), pointed at that backend.
4. Run:

   ```sh
   PASSENGER_DEVICE=emulator-5554 RIDER_DEVICE=emulator-5556 e2e/run-trip.sh
   ```

   Change `PASSENGER_PHONE`, `RIDER_PHONE` or `TERMINAL` if your demo data differs. The
   password is `DEMO_ACCOUNT_PASSWORD` from `itrike-backend/.env`.

## Good to know

- The script sets each emulator's GPS with `adb emu geo fix`. Maestro's own `setLocation` acts
  like a mock-location app, and both apps refuse those.
- The boarding PIN is read from the local database, standing in for the passenger reading it out.
  So the script only works against a local backend.
- Flows find buttons by their English text. Keep the emulator's app language on English. If a
  label in `en.ts` or a screen changes, update the flow. The login fields, the sign-in button and
  the PIN keys have `testID`s because their text appears twice on screen.
- These flows have not been run in CI yet. They need emulators, which the GitHub checks don't start.
