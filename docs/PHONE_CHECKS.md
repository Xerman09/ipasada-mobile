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

> **Blocked:** the apps do not register for push yet. The backend sends pushes through FCM to
> `users.fcm_token` (set by `POST /api/v1/auth/fcm-token`), but neither app calls that endpoint, so
> no phone ever gets a push. This check can only run once push registration is added to the apps.

When it is added, check on both phones, with the app open, minimized, and swiped away:

- Passenger: "driver accepted", "driver arrived" and "trip ended".
- Driver: a new ride offer, and an SOS from their passenger.
- Tapping a notification opens the right screen.
- After signing out, the phone gets no more pushes for that account.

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

## Results

Fill in a row per phone per run. Anything that fails gets an issue and a line in the changelog
when fixed.

| Date | Phone (model, Android, RAM) | Build | 1. Background location | 2. Push | 3. Update popup | 4. Quick checks | Notes |
|---|---|---|---|---|---|---|---|
| | | | | Blocked | | | |
