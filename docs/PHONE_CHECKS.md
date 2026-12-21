# Real phone checks (Phase 31.7)

Emulators and the web preview do not show what cheap Android phones do to apps in the background.
Before each launch, and after any change to location, notifications or updates, run these checks
on **at least two real Android phones** with the **staging** APKs (README "Staging builds").

| | Phone | Why |
|---|---|---|
| A | A cheap phone: 2–3 GB RAM, Android 10–12 (for example a Redmi, Realme C or Tecno) | What most drivers use; it kills background apps hardest |
| B | A recent phone: Android 14 or newer | The newest permission and background rules |

If you can, make one of them a Xiaomi, Oppo, Vivo or Realme: their battery savers stop apps that
other phones leave running.

## Before you start

- Install `iPasada Staging` and `iPasada Rider Staging` on both phones. Both show a STAGING
  ribbon in the corner.
- On staging: a test TODA with a terminal, a driver account approved in that TODA, and a
  passenger account. Their numbers must be in staging's `SMS_ALLOWED_NUMBERS`.
- Note each phone's model, Android version and free RAM in the results table below.

## 1. Rider location in the background

The rider app shares the driver's location during a trip with a foreground service (a "trip in
progress" notification), so it keeps working when the app is minimized.

1. Sign in on the rider app, go online at the terminal, and accept a ride booked from the other
   phone.
2. Allow location **"Allow all the time"** when asked.
3. Check the "iPasada Rider: trip in progress" notification is shown.
4. Press Home (app minimized). Walk or ride at least 300 m over 5 minutes.
5. On the passenger phone and on the portal's live map, check the tricycle moves the whole time.
6. Lock the screen for 10 minutes while moving. Check again.
7. Turn on the phone's battery saver and repeat step 6.
8. End the trip. Check the notification goes away and location sharing stops.

**Pass:** no gap longer than 30 seconds in the trip's saved track. The portal does not draw it
yet; on the staging server, the longest gap in seconds for the newest trip is:

```sql
SELECT MAX(gap) FROM (
  SELECT TIMESTAMPDIFF(SECOND, LAG(recorded_at) OVER (ORDER BY recorded_at), recorded_at) AS gap
  FROM trip_location_tracks
  WHERE trip_id = (SELECT id FROM trips ORDER BY created_at DESC LIMIT 1)
) t;
```

**If it fails** on a Xiaomi/Oppo/Vivo/Realme: Settings > Apps > iPasada Rider Staging > Battery >
"No restrictions" (and "Autostart" on). If that fixes it, the app must ask drivers to do this.

## 2. Push notifications

> Needs a build made with a Firebase file and a server with its key: see `PUSH_SETUP.md`. Without
> them the apps never ask for the permission, and nothing arrives with the app closed.

On a new install, the rider app asks for the notification permission right after sign-in, and the
passenger app when the first ride is booked. Allow it on both, then check each of these with the app
open, minimized, and swiped away:

- **Driver:** a new ride offer. Tapping it opens the app with the offer pop-up on top. An offer that
  ran out does not arrive late.
- **Passenger:** driver accepted, driver arrived, and trip ended. Tapping one opens that ride.
- **Both:** a chat message. Tapping it opens the ride (passenger) or the trip (driver).
- With that ride already on screen, its updates do not also show as a notification.
- Turn notifications off in Android's settings and reopen the app: the driver's home screen and the
  passenger's ride screen say so, and tapping the card turns them back on.
- After signing out, the phone gets no more pushes for that account. Also try signing out in
  airplane mode, then reconnect and open the app once.

**A passenger's SOS is never sent to the driver**, on purpose: the driver may be the reason for it.

## 3. Update popup

1. In the staging portal: System > App releases, add a release one version above the installed
   staging build (for example 1.0.1).
2. Open each app, and also bring it back from the background. The update popup shows the new
   version. "Later" closes it.
3. Mark the release as forced. Reopen the app: the popup cannot be closed.
4. Remove the test release afterwards.

Staging builds never show this popup (it would offer the real app). For this check only, install
the **release** APKs (from a GitHub Release) pointed at staging, or test it on the real apps right
after a release.

## 4. Quick checks on each phone

- [ ] First launch: intro, sign-in with an SMS code, location permission prompt.
- [ ] Booking and accepting a ride, end to end.
- [ ] Phone rotated, dark mode, and a large text size: nothing cut off.
- [ ] Airplane mode for a minute during a trip, then back on: the app catches up.
- [ ] Rider app: restart the phone mid-trip, open the app again, and note whether tracking
      resumes on its own.

## 5. Weak signal and cheap phones (Phase 40)

On phone A (the cheap one) with the staging APKs:

- [ ] **Speed and memory.** With the phone on USB (USB debugging on), run
      `powershell -ExecutionPolicy Bypass -File scripts/phone-speed.ps1 -App rider`, then the
      same with `-App customer`. It opens each app 5 times and prints the start time and memory.
      Aim for a cold start under 4 seconds and under 250 MB. Note both in the table below.
- [ ] **Battery.** The script resets the battery stats when it finishes. Unplug, do a 30-minute
      session (wait in line, take one ride), plug in and run it again with `-Battery`. Note the
      percent the battery dropped too.
- [ ] **A ride that loses signal halfway** (the Phase 40 goal). Accept a ride, tap Arrived and
      Boarded, then turn on airplane mode. Tap Dropped off: the app says the step is saved on the
      phone. Turn airplane mode off: the step is sent by itself, and the trip's times in the admin
      panel are the times you tapped, not the time the signal came back. Try it once with a
      pabili or padala photo too.
- [ ] **Offer by SMS.** Needs the inbound SMS number set up. Put the rider app in line, then
      turn off its mobile data (keep the SIM on) for over a minute. Book from the other phone:
      the driver gets a text with a code. Reply `OO` and the code: the ride is the driver's.
- [ ] **Light mode.** In the passenger app, Settings → Data saver → Always light: ads have no
      pictures, there are no ads on the Account tab or while searching, and errand photos load
      only when tapped.
- [ ] **Pasada Dash** (Phase 47; turn on GAME_ENABLED in Configuration first). Play three rounds: it moves
      smoothly and the tricycle turns the moment you tap. Lock the screen while playing: it is paused when you
      come back. Turn on TalkBack: Go left and Go right work. Then book a ride, tap Play while you wait, and
      accept it on the other phone: the game closes within a few seconds. Play for 10 minutes and note the
      battery drop.
- [ ] **Map without signal** (only if a tile server is set, see `.env.example`): Settings → Map
      without signal → Save, then airplane mode: the town's map still draws.

| Date | Phone | App | Cold start | Memory | Battery, 30 min | Notes |
|---|---|---|---|---|---|---|
| | | | | | | |

## Results

Fill in a row per phone per run. Anything that fails gets an issue and a line in the changelog
when fixed.

| Date | Phone (model, Android, RAM) | Build | 1. Background location | 2. Push | 3. Update popup | 4. Quick checks | Notes |
|---|---|---|---|---|---|---|---|
| | | | | | | | |
