# Changelog — iTrikeMobile

Every change to the iPasada mobile apps is logged here, newest first. Add the entry in the same
commit as the change; `git log -- CHANGELOG.md` finds the commit for any entry.

## 2026-12-23

- **"How many will ride?" (Phase 46.3).** The passenger picks a number when booking a ride now, ahead or on repeat,
  up to what one tricycle may carry in that town. The fare stays the same. With two or more, weRide is switched off,
  because it is one seat per booking. Drivers see the number on the offer, during the trip and on booked rides. The
  question does not show until the server is updated, and not for pabili or padala. In all four languages; the
  Filipino, Cebuano and Ilocano wording needs a native speaker's check.

## 2026-12-22

- **GitHub's checks and app builds can install the packages again.** They used Node 22, whose installer rejects
  our package list, so every check stopped before it started. They now use Node 24, the version we develop with.
  The apps themselves did not change.

## 2026-12-21

- **Drivers still see their trip when they reopen the app without signal.** The current trip is saved on the
  phone, so the stops, boarding PIN and drop-off buttons are there, and steps tapped offline are sent later as
  before. The screen says it is the last saved version. The copy is removed when the trip ends or the driver
  signs out, and is ignored after 12 hours.

- **Both apps stay signed in when opened without signal.** Before, opening the app with no signal (or while the
  server was down) went to the sign-in page. Now it opens as the person who was last signed in, right away, and
  checks with the server when it can. Approved drivers get their main screen, and the app no longer calls them
  "Off shift" before it knows. The phone keeps only what is needed to open, in its secure storage, and forgets it
  at sign-out. Reopening the driver app mid-trip without signal also no longer stops the trip's location sharing.

- **Pasada Dash, a small game in the passenger app (Phase 47).** Drive a tricycle for 60 seconds, pick people
  up and avoid potholes. Passengers find it in Account and while waiting for a driver, once GAME_ENABLED is on
  in the portal. It closes by itself when a driver is found, keeps going if the signal drops, and follows the
  season's look. There are no points or prizes: only a best score kept on the phone. No sound; vibration is
  off until the player turns it on.

- **The icons on the ride payment card are visible again.** They used a colour the app does not have, so they
  were black on the dark theme.

- **Weekly payout in the driver app (Phase 45).** Drivers see what this week's in-app fares add up to, when
  the cash comes, and past payouts. They confirm the cash, or say it never came or was wrong.
- **Drivers no longer collect a fare twice.** The trip screen says when a ride is already paid by Pitaka,
  GCash or Maya, and how much cash is left to collect, if any.

- **Pitaka in the passenger app (Phase 45).** Passengers get a Pitaka screen with the balance, top-up,
  points and vouchers, and history, plus a tile on the home screen. They can pay a ride with it: the fare
  is set aside when booking and given back if the ride is cancelled. Every top-up first says the money
  can't be cashed out. Deleting an account with money left asks a second time. All of it stays hidden
  until iPasada turns Pitaka on.

- **A Firebase file that is not on this PC no longer stops `eas build` before it starts.** It now just
  warns. A build server still stops when the file is missing, so a release never goes out without push by mistake.

- **Both apps can now get notifications while they are closed (Android).** Before, a driver only saw
  a ride offer, and a passenger only knew the driver was there, with the app open.
  - Drivers are asked for permission after signing in, passengers when they book a ride. If it is
    off, a card says so and turns it on.
  - Tapping a notification opens the ride, trip or page it is about, also when the app was closed.
    What is already on screen is not announced twice.
  - Signing out stops that account's notifications on the phone, also when there was no signal.
  - It stays off until the apps are built with a Firebase file: see `docs/PUSH_SETUP.md`. Real
    delivery is not tested yet, because that needs the file and a phone. iPhones are not covered.

- **Both apps dress up for the season (Phase 44).** Christmas, New Year, a town fiesta and the other
  seasons set in the portal now show in the apps, on their dates.
  - Passengers see a greeting on the home screen that can be closed, a small decoration on the Trips
    header, a seasonal highlight color, and a decorated tricycle for the driver on the trip map.
  - Drivers only get a small decoration on the header of the main tabs. Trip, map and offer screens
    never change.
  - The coming seasons are saved on the phone, so each one starts and ends on time without signal.
  - SOS, warnings, prices and main buttons keep their usual colors. Data saver leaves out the
    pictures, simple mode shows no seasonal look, and a new "Seasonal look" switch in Settings
    (Language and display for drivers) turns it off.
  - The pictures are inside the app, under 50 KB for each season.

- **Badges in both apps (Phase 42).** Passengers see their badges on the Rewards screen and drivers
  on the Bonuses screen: the ones earned, the ones in progress ("7 of 10") and the ones not started,
  each with its reward.
  - A new badge shows passengers a short celebration once; it stays still when the phone is set to
    reduce motion. Drivers only get a "New" tag, with no pop-up that could distract on the road.
  - Tapping a badge notification opens the right screen. English and Filipino.
  - Nothing shows until badges are turned on in the portal, and older servers are fine too.

## 2026-12-19

- **Android no longer copies the apps' data into backups or to a new phone (security fix VULN-023).**
  Expo left Android auto backup on, so the rider's saved trip queue, offline trip photos, cached
  map tiles and other app data could end up in the owner's Google Drive or be moved to another
  phone. Both apps now build with backups off, plus rules that exclude all app data from cloud
  backup and phone-to-phone transfer (Android 12+ still allows transfers otherwise). See
  `scripts/no-backup.js`. After a reinstall or a new phone, users just sign in again. Takes
  effect with the next EAS build.

- **Both apps now pin the production server's certificate authority (security fix VULN-021).**
  Builds that talk to `app-ipasada.usintellix.com` accept its certificate only when the chain
  ends at a Let's Encrypt root (ISRG Root YR, X1, X2) or the backup authority Sectigo (R46, E46,
  USERTrust RSA/ECC), so a rogue CA, a corporate proxy or a root installed on the phone can no
  longer read rider and passenger traffic. It is native config written at build time
  (`scripts/cert-pinning.js`): an Android network security config, which also covers the Reverb
  socket, and iOS `NSPinnedDomains`. Dev and LAN builds pin nothing. Android stops enforcing the
  pins after 2028-06-30 so a long-unupdated app is not locked out; store builds refuse to build
  after that date or for a server with no pins. Run `node scripts/check-pins.js` before a release
  or any certificate change; ship an app update before moving to a new CA or key type.

- **Git now refuses app-signing files (security fix VULN-009, repo part).** The release
  keystore, its base64 copy and the secrets notes live outside the repo in the workspace's
  `signing/` folder and were never committed (history checked). `.gitignore` already blocked
  `*.jks` and `*.p12`; it now also blocks `*.keystore`, any `*KEYSTORE*BASE64*` file,
  `GITHUB_SECRETS.md`, a `signing/` folder and EAS `credentials.json`, so a copy dropped into
  the repo can't be committed by accident. Moving the key into a password manager is the
  owner's step.

- **Public and store apps no longer allow unencrypted HTTP (security fix VULN-005).** Both
  apps had Android "cleartext traffic" switched on in every build, and a release build with no
  server address fell back to `http://<phone's dev server>:8001`. A wrong or downgraded `http://`
  address would then have sent sign-in codes, tokens and locations unencrypted. Now a new
  `app.config.js` in each app (logic in `scripts/network-policy.js`) allows cleartext only when the
  build talks to an http dev server: local Expo runs and the eas `apk` LAN profile. The `public`
  and `store` builds get it switched off. A store build with an `http://` API address or a
  non-https Reverb scheme fails at config time, and the GitHub release workflow refuses a
  non-https `EXPO_PUBLIC_API_URL`. The `http://` fallback and Reverb's `http` default now apply in
  dev only.

- **Build tools no longer use versions with known security holes (security fix VULN-004).**
  `npm audit` found 7 problems in packages used while building the apps. The worst, in
  `cross-spawn`, let a crafted command run other commands on Windows, the system these apps are
  built on. `package.json` now has `overrides` that move three packages to their fixed versions:
  `cross-spawn` 7.1.2, `glob` 14 (used by Sentry's build plugin and Jest) and `minimatch` 11 (used
  by Expo's fingerprint). npm's own "fix" would have dropped Expo to 52 and Sentry to an older
  version, so it was not used. `npm audit --omit=dev` now finds 0 problems. Remove an override
  once Expo or Sentry ships the fixed version itself (`npm ls glob minimatch` then stops calling
  it "invalid").

- **The trip e2e script no longer has the database password written in it (security fix
  VULN-003).** The local MySQL root password is no longer `secret`. `e2e/run-trip.sh` now uses the
  password the container already knows, so it keeps working after a password change.

- **GitHub Actions are pinned to exact commits (security fix VULN-002).** The build workflows used
  moving tags like `@v4`, so whoever controls an action's repo could change the code that runs
  while the release keystore and store keys are loaded. Every action now points at a fixed commit,
  with its version in a comment. The checks workflow runs with a read-only token, and Dependabot
  opens a pull request each week when an action has a new version.

- **Store listing: how reviewers sign in (Phase 41).** "Notes for the store reviewers" now
  explains store reviewer accounts: an admin flags one demo passenger and one demo driver in the
  portal, so App Store and Google Play reviewers abroad sign in with the number and password and no
  PH texted code. The numbers and passwords go in "App Review Information" and "App access", and
  the flag is turned off after approval. Never real people's accounts.

- **Drivers can delete their account in the rider app (Phase 41).** Account has a new Delete
  account screen, and drivers still applying find "Delete my account" on their application
  screen. It explains what is erased and what is kept, asks for the password and a final
  confirmation. If the driver is on shift, has a trip or scheduled ride, or their wallet is not at
  â‚±0, the server's message says what to do first. Apple and Google both require in-app deletion,
  so this was needed before submitting the rider app. The store listing draft is updated.

- **Fix: store listing draft matches what the apps really do (Phase 41.3 follow-up).** Ad views
  and taps are saved with the passenger's account, so the privacy answers now say that data is
  linked to the person. Calls and GCash/Maya are marked to list only once they are switched on
  in production, since reviewers test what the listing promises.

- **Store listing draft for both apps (Phase 41.3).** `docs/STORE_LISTING.md` has the Google Play
  and App Store descriptions in English and Filipino, keywords, the rider app's background
  location declaration, and the privacy label and data safety answers based on what the apps
  actually collect. It also lists two things to fix before submitting: the rider app has no
  in-app account deletion yet, and store reviewers abroad cannot receive the SMS sign-in code.
  The Filipino text still needs a native speaker's review, and screenshots still need real phones.

- **Both apps are ready to build for Google Play and the App Store (Phase 41.2).** A new `store`
  build profile makes an Android App Bundle and an iOS build that update from the store. The iOS
  settings Apple checks are set: clear permission texts (no generic "Allow access" ones, and no
  unused microphone or Face ID requests), background location for drivers, the encryption answer
  and a privacy manifest. The version tag now also sets the iOS build number, so update checks
  work on iPhones. `docs/STORE_RELEASE.md` covers accounts, keeping the APK signing key so APK
  users can update from Google Play, building, iPhone checks and adding store releases in the
  portal. Nothing has been built for iOS or uploaded yet; that needs the store accounts.

- **The update popup works for store installs (Phase 41.5).** Google Play and App Store builds
  now ask the server only about their own store's releases. Their popup says "Open Google Play"
  or "Open the App Store" and opens the app's store page, never an APK download, which Google
  Play does not allow. APK builds work exactly as before, and the forced-update lock still
  works in every build. iOS builds now read their own version number too, so the App Store
  build gets update checks as well.

## 2026-12-18

- **Masked calls (Phase 39.5).** The ride chat in both apps gets a Call button, and the driver's stop card gets one for riders who booked without the app. Tapping it asks the server to ring your phone and connect you to the other person through the iPasada number, so neither side sees the other's number. The button only appears when calls are switched on at the server and the ride is in progress.

- **Fare entry at drop-off for text rides (Phase 39.4, rider app).** When a rider booked by text to a place the app doesn't know, tapping Dropped off now opens an "Enter the fare" screen. It shows the most the driver may charge for the distance driven (the town fare ordinance) and refuses anything above it. With no signal, the fare is saved with the drop-off and sent later. The passenger gets the final fare by SMS.

- **Passengers see when points expire (Phase 38.5).** The Rewards screen says when points will expire within 30 days ("50 points expire on Dec 20"). Expired points show as "Expired" in the points history. This goes with the new 12-month expiry on the server, so passengers can use their points in time.

- **Pabili item refunds (Phase 38.2).** On a finished pabili, the passenger app now has a "Problem with the items?" button for 3 days. The passenger picks what went wrong, the amount (up to the item cost) and a short note. The booking then shows the request's status (waiting, refunded or declined, with the reason), and Ride history shows it as a tag.

- **Padala delivery code (Phase 38.1).** At a padala drop-off the rider app now asks for the 4-digit code the receiver got by text, next to the delivery photo. A wrong code is shown to the driver, also when the drop-off was saved offline and sent later. The passenger app shows the sender the code until the parcel is delivered, so they can pass it on if the text is late.

- **Drivers can give their side when their rides are reviewed (Phase 37.6).** When repeated complaints open a review, Account â†’ Conduct notices shows "Your rides are being reviewed" with the reason and a box to write their side, which the TODA and iPasada read before deciding. Drivers can change it until the review closes, then they see the outcome. The Account row shows "Your rides are being reviewed. Tap to give your side." with a badge until they answer.

- **Drivers see the steps and deadline on their own help requests (Phase 37.1).** In the rider app's Help center â†’ My requests, each request now shows who is handling it, when a reply is due (or that it's running late), and a "See all steps" list, the same as the passenger app.

- **"Busy near ... now" card for drivers (Phase 36.5).** When not on a ride, the driver dashboard shows where rides usually start at this hour in their TODA (for example "Busy near Public market now Â· usually about 3 rides start there at this hour"). Tap it to open the spot in maps. It's hidden when no spot is busy enough.

- **Arrival times for passengers (Phase 36.4).** During a ride the trip card shows "About N min away" while the driver comes, then "About N min to your drop-off" once on board. The fare sheet shows about how long the ride takes. The times come from the town's past rides at that hour, not only the distance.

- **Passengers with a wheelchair are told why the ride is taking longer (Phase 36.3).** While the ride waits for a driver with room for a wheelchair, the booking screen says so, and that the next driver in line is asked if none is free in a few minutes.

- **Roads where tricycles may not stop, on the maps (Phase 36.1).** The passenger booking map draws the town's no-stop roads in red; tapping one says why it's closed, so passengers know to move the pin before the booking is refused. Drivers get a new Account â†’ "Roads where you can't stop" screen with the roads on a map and in a list with the reason and end date.

- **Cheap phone fixes and a way to measure them (Phase 40.5).** Three changes:
  - The public APKs now also build for 32-bit phones (`armeabi-v7a`). Before, they were 64-bit
    only and would not install on many cheap Android Go phones.
  - Error reporting (Sentry) is loaded only when the build has a DSN. Sentry is about a quarter
    of the app's code (measured from the Android bundle: 5.8 MB in all), and all of it ran at
    every start even when reporting was off.
  - A new script, `scripts/phone-speed.ps1`, measures start time, memory and battery on a phone
    plugged in over USB. `docs/PHONE_CHECKS.md` has a new section 5 for the Phase 40 checks,
    including finishing a ride that lost signal halfway. Nothing was measured on a real phone
    yet: that needs the phone.

- **Light mode for slow connections (Phase 40.3).** The passenger app has a new Settings â†’
  Data saver choice: Automatic (the default: on by itself over 2G or 3G mobile data), Always
  light, or Off. In light mode ads show with no picture, the ads on the Account tab and while
  searching for a driver are left out, and errand proof photos load only when tapped. The choice
  is kept on the phone. The driver app has no ads or downloaded pictures to cut, so it has no
  light mode.

- **The passenger map can work without signal (Phase 40.2).** When the build sets a tile server
  that allows saving (`EXPO_PUBLIC_MAP_TILES_URL`, plus `EXPO_PUBLIC_MAP_TILES_ATTRIBUTION` for
  its credit line), the map draws those tiles instead of Google's and keeps every tile it shows
  on the phone for 30 days. Without signal it draws from what is saved. Settings has a new "Map
  without signal" section to save the whole town ahead of time (zoom 12 to 17, at most 2,500
  tiles, about 40 MB), update it, or remove it. With no tile server set nothing changes and the
  section is hidden: Google's map and the public OpenStreetMap server do not allow apps to save
  their tiles. Adds `expo-file-system` to the passenger app (needs a new APK build).

## 2026-12-17

- **Errand photos and late steps work without signal (Phase 40.1).** The driver app already
  saved arrived, boarded, dropped off and finish on the phone when there was no signal. Now the
  pabili and padala proof photos are saved too: the photo is copied into the app's own folder
  (so a cleared cache cannot lose it) and sent in order with the other steps when the signal
  returns, then deleted. Each saved step also sends the time it was tapped, so the trip record
  shows when the passenger really boarded or was dropped off, not when the signal came back. If a
  saved photo is lost anyway, the trip screen asks for a new one. Adds `expo-file-system` to the
  rider app (needs a new APK build) and unit tests for the queue.

- **APKs for the public server.** Both apps have a new `public` build profile in `eas.json`
  (`npx eas-cli build -p android --profile public`). Those APKs talk to
  `https://app-ipasada.usintellix.com`, so they work away from the office Wi-Fi, and hold only the
  64-bit ARM code that current phones use, which makes the download smaller. Live updates (Reverb)
  are set to port 443 on the same server and start working once the server passes `/app` on to
  Reverb; until then the apps poll. The `apk` profile still makes the Wi-Fi test build.

## 2026-12-10

- **Install-from-a-file APKs built on Expo's servers.** Each app now has an `eas.json` with an
  `apk` profile, and both apps are linked to Expo projects (`@xerman09/itrike-customer`,
  `@xerman09/itrike-rider`). `npx eas-cli build -p android --profile apk` (run in `apps/customer`
  or `apps/rider`) builds an APK you can copy to a phone, with no Android Studio on the PC. These
  test builds talk to the backend on this PC over Wi-Fi (`http://192.168.10.170:8001/api/v1`,
  Reverb on port 8080); change the IP in `eas.json` if the PC gets a new one. The Reverb key is
  stored on Expo (preview environment), not in the repo.

- **Your town's hotline in both apps (Phase 35.3).** The Help and Safety screens in the
  passenger app, and the Help and emergency-contacts screens in the rider app, now show "Call the
  {town} hotline" and "Email {town} support" when the town has them. Tapping opens the dialer or
  mail app. Drivers see their TODA's town. Passengers see the town where they last were (only
  if location is already allowed; the app never asks just for this), else the town of their
  last ride.

- **"Tell me when it opens" (Phase 35.2).** The coming-soon screen has a button that puts the
  passenger on the town's waiting list. They get a push and an SMS when the town opens, can stop
  waiting from the same screen, and the screen remembers that they asked. The part of the app
  that spots a "town not open" reply moved to its own file, with a test.

- **"Coming soon to your town" (Phase 35.1).** When the pickup is in a town that is still being
  set up, or paused, the fare sheet now shows a proper screen with the town's name, what is
  going on, and the town hotline to call, instead of the server's error text. In English and
  Filipino.

- **CI fails when a translation is missing (Phase 34.5).** `npm run i18n:check` now also checks
  that every English key in the language files has Filipino, and that every `tl('…')` sentence
  has a Filipino line in `text.fil.ts`; it runs on every push and pull request. Both apps are
  down to 0 hard-coded strings, so any new English text written straight into a screen fails the
  check. `node scripts/i18n-scan.js --missing-json` prints what still needs Filipino.

- **Rider screens in Filipino (Phase 34.3).** The driver application steps, dashboard, queue
  and selfie check, boarding PIN, no-show, errand proof, active trip, earnings, wallet, bonuses,
  papers and renewals, ratings, notices, tricycle care, emergency contacts, help and support now
  follow the rider's language (`apps/rider/src/i18n/text.fil.ts`). The Account screen also shows
  the right language name for Bisaya and Ilokano; it used to say "English".

- **Passenger screens in Filipino (Phase 34.2).** Everything a passenger sees after sign-in now
  follows their language: the welcome slides, booking map, scheduling, ratings, ride history,
  booked rides, payment methods, saved places, rewards, fare discounts, help, support, privacy,
  profile and account deletion. The Filipino lives in `apps/customer/src/i18n/text.fil.ts`,
  keyed by the English sentence, so screens use `tl('English text')` and stay readable. Bisaya
  and Ilokano show English on these screens until the native review (34.6).

- **Sign-in and the shared screens in Filipino (Phase 34.2).** Sign-in, sign-up (code, consent,
  details, password rules), the identity check, the update popup, trip chat and its quick
  replies, the SOS slider, "Is everything OK?", the new-terms screen and announcements now follow
  the person's language, as do the error messages ("Cannot reach the server", "Too many
  attempts"). The sign-in screen has language chips (English, Filipino, Bisaya, Ilokano), so a
  new user can pick before they can read the rest; the choice is saved to the account once they
  sign in. The phone remembers the last language, so signing out no longer flips the screens back
  to English. Bisaya and Ilokano still show English on these screens until the native review.

- **List every English string left in the apps (Phase 34.1).** `npm run i18n:scan` reads both
  apps and the shared package and lists text written straight into a screen instead of the
  language files, by file and line (804 strings in 71 files today). `npm run i18n:check` fails
  when a screen gains new hard-coded text, against `scripts/i18n-baseline.json`, so the list can
  only shrink as the next steps translate it.

- **Link a GCash or Maya account (Phase 33.7, passenger app).** Account â†’ Payment methods no longer
  says "coming soon". When the server's gateway can link wallets, a "Linked accounts" list lets the
  passenger link GCash or Maya (approved in the wallet app; the screen updates when it is done)
  and unlink it after a confirmation. A linked account pays GCash or Maya rides by itself when a
  driver accepts, and the ride screen says so. When linking isn't available, the screen says so
  plainly. The method descriptions now say you pay once a driver accepts, not when you book.

- **Top up the wallet by GCash or Maya (Phase 33.5, driver app).** The wallet screen has a top-up
  card when the server has a payment gateway: pick an amount (â‚±100, â‚±200, â‚±500 or your own,
  within the limits) and GCash or Maya, and the checkout opens. A top-up waiting for confirmation
  shows under the balance, and the screen refreshes until it lands. Cash top-ups at the TODA
  still work as before.

- **Pay a ride by GCash or Maya (Phase 33.3, passenger app).** The fare sheet shows GCash and Maya
  only when the server has a payment gateway connected, with a line saying you pay once a driver
  accepts (and can still pay cash at drop-off). On an accepted GCash or Maya ride, the ride screen
  shows a "Pay â‚±â€¦ with GCash" button that opens the checkout, then "Paid" or, after a no-show or
  a late payment, "â‚±â€¦ was sent back". The "pay ahead" choice in the verification prompt is hidden
  when online payment is off. New strings in English, Filipino, Cebuano and Ilocano.

- **The apps report their version (Phase 32.6).** Every API request now sends `X-App-Version`
  (the installed app's version, for example 1.2.0), so the App releases page can count how many
  phones run each version and show when an old one can be forced off. Nothing else about the
  phone is sent with it. Expo Go and the web preview send no version.

## 2026-12-09

- **Crash reports from both apps (Phase 32.1).** The passenger and driver apps now send crashes
  and unhandled errors to Sentry, tagged with the app, its version, staging or production, and
  the driver's town. Before a report leaves the phone, names, phone numbers, coordinates, request
  bodies, query strings and the device name are removed, and console logs are not sent (tested in
  `errorScrub.test.ts`). It stays off until the build has a DSN (`SENTRY_DSN_CUSTOMER` /
  `SENTRY_DSN_RIDER` in GitHub; see the README) and never runs in development.

- **Real phone check list (Phase 31.7).** New `docs/PHONE_CHECKS.md`: what to test on two real
  Android phones (one cheap, one recent) with the staging builds. It covers rider location with
  the app minimized, the screen locked and battery saver on (with a database query for the longest
  gap in a trip's track), the update popup, and quick end-to-end checks, plus a results table.
  Found on the way: **the apps never register for push notifications.** The backend can send them
  and has `POST /api/v1/auth/fcm-token`, but neither app calls it, so no phone gets a push. The
  push check is marked blocked until that is added.

- **Staging builds of both apps (Phase 31.3).** A new workflow builds both APKs pointed at the
  staging server, on a push to `staging` or by hand. They are named "iPasada Staging" and
  "iPasada Rider Staging" and have their own package names, so they install next to the real
  apps. A STAGING ribbon in the top-right corner of every screen means they are never mistaken
  for the real apps. Staging builds never show the update popup, which would offer the real app.
  See README "Staging builds".

- **Phase 30.7: README "How tests run"**: what GitHub checks on every push (typecheck and lint,
  unit tests), how to run them locally, where new unit tests go, and that `main` should only accept
  pull requests whose checks are green. Also `.gitattributes` keeps shell scripts on LF line
  endings, so `e2e/run-trip.sh` still runs after a Windows checkout.

- **Phase 30.6: tap-through tests with Maestro** (`e2e/`). Flows that use the real Android apps
  like a person: the rider goes online and joins the queue, the passenger books, cancels and books
  again, the rider accepts, enters the boarding PIN and drops off, and the passenger rates.
  `e2e/run-trip.sh` runs them as one trip on two emulators against the local demo backend. See
  `e2e/README.md`. Not run yet: this PC has no Android emulator, so the button labels were checked
  against the code and the passenger web app only.
  - The login fields, the Sign in button and the rider's PIN keys got `testID`s so the flows
    can tell them apart from text that appears twice on screen. Nothing changes for users.

- **Phase 30.5: unit tests with Jest** (`npm test`, 39 tests, also run on GitHub). They cover the
  logic that is easy to get wrong without noticing:
  - phone numbers: 0917…, 917…, 63917… and +63917… all become +63917…;
  - voucher and points discounts on the fare: rounding to the centavo, the minimum fare, the
    most a voucher may take off, never more than the fare (the server uses the same rules);
  - the error sentence a user reads when a request fails (validation, too many tries, timeout,
    server unreachable, wrong app);
  - languages in both apps: every Filipino, Bisaya and Ilokano string exists in English, and a
    missing one falls back to English.
  `normalizePhone` moved to its own file (`packages/shared/src/ui/phone.ts`) so the tests can load
  it without React Native. The apps import it the same way as before.

- **Phase 30.4: checks run on GitHub for every push and pull request**
  (`.github/workflows/checks.yml`): TypeScript and ESLint for both apps. A type error or lint
  error now shows up red on GitHub. Locally, `npm run typecheck` and the new `npm run lint` run
  the same checks. Both apps already pass.

- **Phase 29.7: full check of the passenger app**: went through the passenger screens in the
  running app in light mode, dark mode, and simple mode with large text, and fixed what was left.
  - The "Log out?" and other confirm sheets: the dimmed backdrop no longer wraps the sheet's
    buttons. It still closes the sheet when tapped, and the web build no longer warns about a
    button inside a button.
  - The home screen's loading spinner and the "Saved" tick after saving a place use the theme
    color instead of fixed color codes.
  - Checked: Pabili and Padala from the home tiles in both modes, simple mode (Ride only), sign-in
    and sign-out, Account, Settings, Rewards, Help, Notifications and My requests.
  - Not checked in the running app: the trip chat, the update popup and the errand card during a
    live errand (they need a driver or a new release), and the rider app, whose shared screens
    only got passenger-only colors. Both apps typecheck.

- **Phase 29.6: help, notifications, trip chat and the update popup**: checked the Help center,
  Notifications and My requests in the running app; they already matched the redesign. Two shared
  pieces the passenger sees were still amber:
  - Trip chat with the driver: your own messages and the send button are emerald with light text
    in the passenger app (they were amber with navy text). The loading spinner is emerald too.
  - The "Update available / Update required" popup: the label is gold and "Download update" is an
    emerald button.
  - The rider app keeps amber for both.

- **Phase 29.5: rewards in emerald**: the Rewards page and the reward choice when booking still had
  bits of the old bright green. (Passengers have no wallet; payment methods were checked in 29.4.)
  - On the fare sheet, the picked reward (points or a voucher) is a solid emerald chip with light
    text, the same as the picked help and payment chips.
  - Rewards page: the "+10" points in the history and the "promo code added" message are emerald.
  - Checked the Rewards page in light and dark mode.

- **Phase 29.4: account screens checked**: went through every account page in the running app,
  in light and dark mode: Account, My information, Edit details, Saved places, Emergency contacts
  (Safety tab), Settings and Payment methods. They already matched the redesign (phase 5).
  - One fix: the always-on "Ride updates" switch in Settings used a fixed mint color, the dark
    mode shade, even in light mode. It now uses the theme's emerald like the other switches, and
    screen readers name it.

- **Phase 29.3: last blue bits in sign-in are emerald**: redesign phase 6 restyled sign-in, but
  three small pieces were still sky blue in the passenger app.
  - The "Local test server: the code is ..." note on the sign-in and code screens (only seen on a
    test server).
  - The "Read the full Terms / Privacy" link on the "please accept the new terms" screen.
  - The shared accent now has a note color for these. The rider app keeps its blue notes.
  - Checked in the running app: sign-in, a new-phone code, sign-in with a texted code, the intro.

- **Phase 29.2: errand screens in emerald and gold**: the Pabili and Padala parts of booking now
  match the rest of the passenger app. They still used the old bright green.
  - The errand form in the fare sheet has an emerald outline and a gold icon tile (bag for pabili,
    box for padala) beside its title.
  - The "Errand fee · You pay" strip (also shown when points or a voucher take money off) is
    emerald instead of bright green, and reads well in dark mode.
  - The errand card during the trip (what is bought or sent, the photos) gets the same outline and
    gold icon tile.

- **Phase 29.1: Pabili and Padala are back on the home screen**: the tiles said "coming soon",
  but errands have worked since Phase 24. The redesign had hidden them.
  - Tapping Pabili or Padala picks it (gold, like Ride) and says what to pin: the store for
    pabili, where the parcel goes for padala.
  - After a pin or a saved place, the fare sheet opens on that service with its form ready
    (what to buy and the budget, or who receives the parcel). It can still be changed there.
  - Simple mode keeps to rides, as the fare sheet already did.
  - Removed the "coming soon" text in all four languages and added the two hints.

- **Passenger redesign, last pass: Bisaya and Ilokano catch up, last amber removed**
  - Bisaya and Ilokano now cover every passenger string (86 were missing in each): the Trips tab,
    the new home screen and services, the app tour, Appearance, account row subtitles, ads and the
    Pabili/Padala errand text. Before, these showed in English. They are drafts that still need a
    native speaker's review.
  - The last amber bits in the passenger app are now emerald: the startup spinner and the ad
    button and link. "Waiting" status badges use the gold palette.
  - Checked in dark mode with Bisaya on: home, Trips and Account read well and the tab labels fit.

- **Passenger redesign, phase 6: sign-in and first launch in emerald and gold**: everything a new
  or signed-out passenger sees now matches the rest of the app.
  - Intro slides: emerald logo, icon tile, step dots and "Next / Get started" button, with gold
    accents. In dark mode the glow behind the icon is softer.
  - Sign-in: emerald logo, links, "Sign in" button and the outline of the field you are typing in.
  - Sign-up, the code screen, your details, "Review and accept", the full Terms and Privacy pages,
    the ID check and the "please accept the new terms" screen: emerald buttons, links, choices and
    tick boxes, with gold icon tiles and bullet dots.
  - These screens are shared with the rider app. A new shared `useAccent()` picks the colors by
    app, so the rider app keeps its amber and navy sign-in (checked in the preview).

- **Passenger redesign, phase 5: the Account tab in emerald and gold**: the Account tab and all
  its pages now match the new look.
  - Main buttons (Save, Send to support, Share my code and others) are emerald instead of amber.
  - Your initials circle is emerald. The Rewards points card is emerald in light mode.
  - Switches in Settings, the checkmarks for language, appearance, text size and payment, and
    the round tick boxes in Fare discount and support ratings are emerald.
  - Gold is used for highlights: the "verify your identity" card, the empty-page icons, the
    voucher icons, the selected support topic, the unread-notification dot and the stars.
  - Loading spinners use one shared emerald spinner (mint in dark mode).
  - Status badges ("Being checked", "Waiting for reply" and others) keep their own colors.

- **Passenger redesign, phase 4: Trips and Safety tabs in emerald and gold**: both tabs now match
  the rest of the new look.
  - Trips: the pickup dot is emerald and the drop-off dot is gold, the same as on the map (the
    drop-off was red). Rating stars and loading spinners use the new colors. Booked rides
    (Account → Booked rides) gets the same spinner.
  - Safety: "Save contact" is emerald instead of amber.
  - Ride status badges (for example "Finding a driver") keep their own status colors.

- **Passenger redesign, phase 3: the ride itself in emerald and gold**: every screen from "finding
  your tricycle" to the rating now matches the new look. Checked with a full test ride
  (booked, accepted, driver arrived, boarded, dropped off, rated) in light and dark mode.
  - Ride screens and the Trips and Safety tabs have an emerald header in light mode instead of
    navy. Dark mode keeps the dark header.
  - The boarding PIN card is emerald. "Share live trip" and the waiting timer are emerald.
  - On the ride map, your pickup pin is emerald and your drop-off pin is gold.
  - Shared rides: the next stop is gold. The unread-messages badge is gold.
  - Rating: the stars are gold and "Send rating" is emerald.
  - The red SOS slider and the red cancel button stay red on purpose.

- **Passenger redesign, phase 2: booking screens in emerald and gold**: the screens between
  "Where to?" and a booked ride now match the new home screen.
  - Fare sheet: the Book button, the selected payment and needs chips, "Change", the iRide card
    and the loading spinners are emerald. "Save place", the rush-hour notice and the selected
    saved-place chip are gold. The iRide badge has readable text in dark mode too.
  - The drop-off pin on the map is the design's gold instead of amber.
  - Book for later: the selected day and repeat-day chips are emerald with light text.
  - TODA QR scanner: emerald buttons and links; the greyed-out "Look up" is readable now.
  - The shared big button has a new emerald option that only the passenger app uses, so the
    rider app keeps its amber buttons. Sign-in screens move to emerald in a later phase.

- **Passenger redesign, phase 1: home screen checked and fixed**: we checked the new emerald and gold
  home screen in the running app, in light and dark mode, and fixed what was off.
  - Tab labels (Ride, Trips, Safety, Account) were cut off at the bottom. The tab bar is now a
    little taller, and still leaves room for the phone's home bar.
  - The how-to tour that opens on first use now matches the new look: an emerald button and step
    dots, a gold ring around what it points at, and a gold icon tile instead of amber.

## 2026-12-08

- **New passenger home screen (emerald and gold)**: the Ride tab now matches the new design.
  - The map sits on top with a location pill and a recenter button; a white sheet below has
    the greeting, a "Where to?" bar with the TODA QR scanner, Ride / Pabili / Padala tiles,
    saved-place chips (Home, Work, Add) and recent drop-offs.
  - Pabili and Padala only say "coming soon" for now; rides are the only service.
  - The tab bar has five buttons: Ride, Trips (ride history), a "+" that goes straight to
    booking, Safety and Account. Active tabs are emerald instead of amber.
  - Headings use Outfit (new font for the passenger app); body text stays Plus Jakarta Sans.
  - New emerald and gold colors (with dark versions) in the shared theme; the rider app does
    not use them, so it keeps navy and amber.
  - New strings in English and Filipino. Bisaya and Ilokano show English for now.

- **Dark mode, phase 7: choose Light, Dark or System**: both apps now follow the phone's light or
  dark setting by default, and anyone can pick their own.
  - Passenger app: Account → Settings → Appearance.
  - Rider app: Account → Language and display (renamed from Language) → Appearance.
  - The choice is kept on this phone only, not on the account, like the phone's own setting.
  - Before this, the passenger app was always Light and the rider app always Dark. People who
    never picked a theme now get the phone's setting.
  - New strings in English and Filipino. Bisaya and Ilokano show English for now.

## 2026-12-07

- **Dark mode, phase 6: the rider app has a light look**: every rider screen now follows the theme.
  It still opens in Dark unless Light was saved; the switch in Settings comes in phase 7.
  - Fixed navy, white and slate colors became the shared role colors. Pages use `bg-canvas` with
    `bg-surface` cards, the same layering as the passenger app. The see-through white lines and
    fills (`border-white/10`, `bg-white/10`) became `border-ink/10` and `bg-ink/10`, so dark mode
    looks as before and light mode gets soft gray ones.
  - Amber, red, green and blue text and icons use darker shades on white and the old light shades
    in dark mode. Text on amber, red and green buttons stays as it was.
  - Badges, rows and buttons in the rider account screens, the support chips and the shift switch
    no longer use fixed colors.
  - Headers are navy in light mode and the dark surface in dark mode, the same as the passenger app.
    The tab bar and page background follow the theme.
  - The shared sign-in, consent, legal, chat, ride-check, announcement and ID-check screens no
    longer have a separate navy rider version. Both apps use the same theme colors there.
  - Fixed the passenger sign-in logo text, which was navy on dark in dark mode.

## 2026-12-05

- **Dark mode, phase 5: the passenger app has a dark look**: every passenger screen now follows the
  theme. It still opens in Light unless Dark was saved; the switch in Settings comes in phase 7.
  - Screens and components use the role colors (`bg-surface`, `text-ink`, `text-muted`, ...) in place
    of fixed white and slate. Tinted badges and notes get dark versions (`dark:bg-amber-400/10`,
    `dark:text-amber-300`, ...). Text on amber buttons stays navy.
  - Selected chips and the main navy buttons turn light with navy text in dark mode, so they still
    stand out.
  - Icons can take their color from a class now (`className="text-ink"`). `@itrike/shared` registers
    this for Ionicons, so icons follow the theme like text does.
  - Headers, the tab bar, the status bar and the page background read `useTheme()`.
  - Maps go dark too. The browser map uses the same tile filter as the web portal. Google Maps gets a
    night style, and Apple Maps follows the theme.
  - The shared sign-in, consent, chat, ride-check, announcement and legal screens follow the theme in
    the passenger app. The rider app's own dark colors there are unchanged. The update dialog now
    follows the theme in both apps, so the rider app shows it dark.

- **Dark mode, phase 4: theme foundation for both apps**: the apps can now switch between light and
  dark. Neither app looks different yet.
  - The role colors (`bg-surface`, `text-ink`, `border-line`, ...) now follow the theme. One file in
    `@itrike/shared` (`src/theme/roles.js`) holds the light and dark values. It feeds both the
    Tailwind preset and the app code.
  - New `useThemeStore` / `useTheme()` in `@itrike/shared`. They hold the System / Light / Dark choice,
    save it on the phone (each app keeps its own), and apply it to NativeWind. A phone's own dialogs
    and keyboard follow the choice too.
  - `useTheme()` gives real color values for code that can't use classes, like headers, icons and
    the status bar.
  - Both apps load the saved choice before the first screen shows, so the theme never flashes.
  - For now the passenger app defaults to Light and the rider app to Dark, the same as today. The
    default becomes System once every screen is converted (phases 5 to 7).
  - `userInterfaceStyle` is now `automatic` in both `app.json` files so System can follow the phone.
    This needs a new native build.

- **Dark mode, phase 1: shared color names**: the shared NativeWind preset now has role colors
  (`canvas`, `surface`, `ink`, `muted`, `line`, ...) with the same names and values as the web portal.
  - The light values work as plain classes today (`bg-surface`, `text-ink`); the matching dark set is
    ready for when the apps get their own light/dark switch (phase 4). Nothing changes on screen yet.

## 2026-12-04

- **More languages and inclusion (Phase 27)**: both apps are easier to use in your own language
  and for older passengers.
  - **Filipino on the ride flow:** the passenger app's home, fare, booking, trip and safety
    screens, and the rider app's queue, ride offer and trip screens, are now in Filipino too.
  - **Bisaya and Ilokano (drafts):** both apps can be switched to Cebuano or Ilocano. These are
    first drafts of the menus and the ride flow and need review by native speakers; anything not
    translated shows in English.
  - **Text size:** a Normal, Large or Extra large setting in both apps, saved to the account.
  - **Simple mode (passenger app):** bigger text, no ads, and only iRide when booking, for older
    passengers or anyone who wants fewer choices.
  - **Help on rides:** passengers can ask for room for a wheelchair, a hand for a senior, or
    space for a lot of baggage, as a default in Settings or on each booking. Drivers see what was
    asked for on the ride offer and during the trip.

- **Complaints with deadlines (Phase 26)**: in the passenger app, My requests now shows who is
  handling each request (the TODA or iPasada support) and when to expect an answer, flags it
  when it runs late, and lists every step so far. Once a request is resolved, the passenger can
  rate how it was handled from 1 to 5 stars with an optional comment. The shared API type gains
  the new fields and `supportApi.rate()`.

## 2026-12-03

- **Pabili and padala (Phase 24)**:
  - **Passenger app:** the fare sheet has Ride, Pabili and Padala.
    - **Pabili:** the chosen point is the store. Say what to buy and the most you will pay. It is
      cash only, and the price shows the fare plus "+ items".
    - **Padala:** say what the parcel is and who receives it (name and mobile number).
    - The booking and trip screens show the errand instead of the boarding PIN: where it is, what
      the items cost, what to pay at delivery, and the driver's proof photos.
  - **Rider app:**
    - The offer says it is a pabili or padala, what to buy or carry, the errand fee and the item
      budget.
    - On the trip, instead of a PIN, the driver takes a photo when they get the parcel or buy the
      items (with the receipt total), and another at delivery. The app then says how much to
      collect.
    - The recipient's number can be called from the card, and pabili has no no-show button (it
      starts at a store).

- **Passenger rewards and referrals (Phase 23)**, in the passenger app:
  - **Account → Rewards**: points and what they are worth, vouchers with their expiry, add a
    promo code, your invite code with a Share button, a box for a friend's code (before your
    first ride), and points history.
  - **Fare sheet**: a Rewards row offers points or a voucher that works on this fare and TODA;
    the discount and "You pay" show before booking, and the Book button shows the price after it.
  - Reward notifications open the Rewards screen.

## 2026-12-02

- **Driver earnings and incentives (Phase 22)**, in the rider app:
  - **Home**: a Bonuses card shows the nearest goal ("3 more passengers for today's ₱50
    bonus") with a progress bar, and any boost that is on now.
  - **Account → Bonuses**: goals, streaks and boosts running now, and bonuses earned (in the
    wallet, or paid in cash by the TODA).
  - **Account → Earnings**: bonuses per day, and a **Yearly summary** for this year or last
    that opens a printable page (save as PDF) or a spreadsheet, for BIR or a loan.
  - **Account → Tricycle care**: oil change, brakes, tires and registration reminders (tap to
    set how often or mark done today), your own reminders, and a fuel log with this month's
    spend and km per litre.
  - The wallet labels bonus credits, and bonus and tricycle-care notifications open the right
    screen.

- **Riders booked without the app (Phase 21)**: in the rider app's active trip, a passenger
  booked by the TODA dispatcher, the hotline or a text shows a "Walk-in", "Phoned in" or
  "Booked by text · no app" tag instead of the Message button. These riders have no app to
  chat in, and the dispatcher or a text gave them the boarding PIN.

- **Book ahead and regular rides (Phase 20)**:
  - **Passenger app:** "Book for later or repeat" on the fare screen.
    - **One time:** pick a day (today to 6 days ahead) and a time, which steps by 15 minutes and
      needs no date picker.
    - **Repeat:** pick weekdays, for example Mon to Fri at 6:30 AM for school.
  - **Account → Booked rides:**
    - lists upcoming rides, showing the driver once one accepts, plus the estimated cash fare and
      repeat rides;
    - rides can be cancelled and repeats stopped there;
    - a ride that has started opens with "View ride".
  - **Rider app, Account → Booked rides:** rides booked ahead in the driver's TODA for the next
    2 days, with Accept, and the driver's own accepted rides with "Can't make it". The Account row
    shows how many are open. Translated to Filipino.
  - New `scheduledRideApi` in the shared package.
- **Safer rides (Phase 19)**:
  - **"Is everything OK?"** When a trip stops for a while or leaves the usual route, the live trip
    screen in both apps asks "Is everything OK?". "I'm OK" closes it, and "I need help" alerts the
    SOS team and the person's emergency contacts at once.
  - **Chat during the ride:** "Message (driver)" on the passenger's live trip and "Message
    (passenger)" on each stop in the rider app, with quick replies such as "I'm at the pickup
    point" or "On my way, about 3 minutes". New messages show a count. Phone numbers stay private.
    The chat stays open 30 minutes after drop-off.
  - **Share every ride automatically** (passenger app, Settings → Safety): texts your emergency
    contacts a live link when each ride starts.
  - **Mid-shift selfie check** (rider app): during a long wait in line, a "Quick selfie check" card
    with a 10-minute timer asks for a new selfie. Missing it takes the driver out of line, and the
    app explains why.
  - New shared `RideCheckBanner` and `TripChatSheet`, with new `safetyApi` and `driverApi` calls.
- **Rider app: cancelled offers close at once.** When a passenger cancels while a ride is being
  offered to you, the offer screen closes right away with "The passenger cancelled that ride. You
  kept your place in line." Before, it counted down the full 20 seconds, and tapping Accept failed.

## 2026-11-30

- **Driver and Passenger APK portfolio and LinkedIn showcase kits**: added 14 Driver App (`iTrike
  Rider`) mobile screenshots under `portfolio_assets/driver_apk/` and 19 Passenger App (`iTrike`)
  mobile screenshots under `portfolio_assets/passenger_apk/`, along with separate kits
  `PORTFOLIO_AND_LINKEDIN_SUMMARY_driver_apk.md` and
  `PORTFOLIO_AND_LINKEDIN_SUMMARY_passenger_apk.md`.

## 2026-12-01

- **Cancel a booking:** while the app is still looking for a tricycle, a "Cancel booking" button
  (with a "Keep looking" option) cancels it for free. Once a driver has accepted it can no longer
  be cancelled there, and the app says so. New `passengerApi.cancel` in the shared package.
- **Accessibility pass (Phase 18):** every tappable element in both apps now tells screen readers
  what it is; the last two were the "Close" backdrops behind bottom sheets. Grey hint text on
  white in the passenger app (section titles, times, the version line) is darker, so it meets the
  4.5:1 contrast minimum. Both apps follow the phone's text size setting.
- **Rider app catch-up (Phase 16)**:
  - **Filipino:** a new Account → Language setting (English or Filipino) is saved to the driver's
    account, as in the passenger app. Filipino covers the tab bar, the Account tab and the new
    screens; other screens stay in English for now.
  - **Wallet** (Account → Wallet): the balance and the last 20 movements. Changes made by iPasada
    in the portal are marked "Adjusted by iPasada" with the reason given.
  - **Notifications inbox** (Account → Notifications): the last 30 days of updates, such as wallet
    changes, lost items and support replies, with a "new" count on the Account tab.
  - **Lost and found** (Account → Lost and found): items passengers left in the tricycle and the
    driver's own reports, with their status and the TODA's note. "I found something" opens the
    support form with the trip to choose, so the right passenger is told.
  - New `driverApi.lostItems`, `preferences` and `setLocale` in the shared package.
- **Passenger app catch-up (Phase 15)**:
  - **Notifications inbox** (Account → Notifications): the last 30 days of updates in one place,
    such as refunds, lost items, discount checks and support replies. A count shows on the Account
    tab when something is new. Tapping an update opens the ride, Help, support or discount screen.
  - **Lost and found:** Help center now lists "My lost items", each marked "Looking for it",
    "Found", "Returned" or "Not found", with the TODA's or iPasada's note.
  - **Refunds:** a refunded ride shows a green "Refunded ₱…" tag in Ride history.
  - The shared package has new `inboxApi` and `lostItemApi`, and ride history items carry `refund`.
- **Ads in the passenger app (Phase 13)**: ads approved in the portal now show in four spots,
  each a small card labelled "Sponsored" that can be hidden for the day:
  - the Ride tab, under the Home/Work shortcuts, before a drop-off is picked (a slim row);
  - while looking for a tricycle;
  - after the ride, once the rating is done or skipped;
  - near the bottom of the Account tab.
  - Never during a trip, on SOS, at sign-up, in payment steps or on the "We updated our terms"
    prompt.
  - "Learn more" opens the advertiser's site in the browser; "Call now" opens the dialer.
  - With "Promos and news" off, only the Ride tab card shows, and the setting now says so.
  - Views (at least half the card on screen for one second), taps and hides are sent in batches
    every 30 seconds or when the app goes to the background, so they cost little data. A failed
    send is retried. The location sent for TODA/town targeting is rounded to about 100 m.
  - New `adApi` and `adImageUrl` in the shared package.
- **Help and legal text from the portal, and "We updated our terms" (Phase 10)**: the Help
  center in both apps shows the questions edited in the portal, and the Terms and Privacy Policy
  screens (including the version on the sign-up consent step) show the published version. Each
  keeps the text it shipped with as a fallback when offline or before anything is published. When
  iPasada publishes a version that asks for acceptance again, signed-in passengers and drivers see
  what changed, can read it in full, and must tap "I agree" (or sign out) to continue.
- **Announcement banners (Phase 3)**: the passenger app's Ride tab (under the greeting) and the rider
  app's Dashboard show the newest announcement from iPasada or the TODA. Tap to read all of it, or
  close it to hide it for good. Promos show in blue. Built once in the shared package
  (`AnnouncementBanner`).
- **Conduct notices (Phase 2)**: rider app → Account → Conduct notices lists warnings and
  suspensions from iPasada or the TODA, with the reason, and shows "You are suspended" with the end
  time while a suspension is in force. A badge on Account shows how many are new; opening the screen
  marks them read.
- **Renew a paper (Phase 1)**: rider app → Account → Documents now has "Renew a paper" for the
  driver's license, MTOP franchise and NBI clearance. Drivers enter the new valid-until date, take or
  choose a photo, and send it; the screen shows when it is being checked, or why it wasn't accepted.
  Once an admin approves it, an account on hold because of that paper becomes active again.
## 2026-11-29

- **SOS for drivers**: the rider app's trip screen now has the same slide-to-send SOS as the
  passenger app. It alerts the iPasada command center with the driver's location (or the first
  pickup if the phone has no fix) and texts their emergency contacts the trip link, then offers
  "Call 911" and "Send my location again". Drivers can add up to 3 emergency contacts under
  Account → Emergency contacts. The SOS slider moved to the shared package so both apps use the
  same one; `expo-haptics` was added to the rider app for its vibration.
- **Rider app Account tab rebuilt**: a profile header (driver code, status, rating), warnings when the
  license or MTOP expires within 30 days or has expired, and new screens: My ratings (average, star
  breakdown, anonymous comments), Earnings (last 7 or 30 days: fares, commission, what you kept, per
  day), Documents and tricycle (license, TODA, MTOP and papers on file with expiry badges), Help
  center for drivers, Contact support and My requests, Terms and Privacy, and sign-out with a
  confirmation.
- **How-to tour for new passengers**: after a passenger signs in for the first time on a phone, the
  Ride tab shows an 8-step guided tour once the map is up. It dims the screen around the map (drop a
  pin), Home/Work shortcuts, the destination QR button, and the Safety and Account tabs, and has cards
  for the fare screen and the boarding PIN. Skip, Back and Next; shown once per account on each phone
  (and in Filipino when that language is chosen). Help center → "How to use iPasada" replays it.
- **Fare discount**: Account → Fare discount (also from My information) lets a senior citizen, PWD
  or student send a photo of their ID for checking. The screen shows when it is being checked, why
  it was not approved (to fix and send again), or that 20% is off every ride and until when.
- **Contact support and default payment**: Help center now has "Report a problem with a ride",
  "Contact support" (pick a topic, optionally one of your recent rides, and describe it) and "My
  requests", which shows each request's status and iPasada's reply. Payment methods lets you choose
  Cash, GCash or Maya as your default; the fare screen starts with it. Linking a GCash or Maya
  account is still marked coming soon.
- **Settings that work, and Filipino**: Settings now saves "Promos and news" (off by default; ride
  updates stay on) and the app language to your account. Choosing Filipino translates the tab bar,
  the Account tab and Settings; other screens are still in English and say so. Added `zustand` to
  the customer app's own dependencies (it was only reachable through the shared package).
- **Privacy and data, working**: the Privacy screen lists the Terms and Privacy versions you agreed
  to and when, "Get a copy of my data" downloads a .json file (share sheet on a phone), "Correct my
  details" opens the edit form, and Delete account now works: it explains what is erased and kept,
  asks for your password and a final confirmation, then signs you out.
- **Ride history**: Account → Ride history now lists your past rides (date, route, fare, status,
  driver and your rating), loads more as you scroll, and opens a ride when tapped.
- **Edit your details**: My information now shows birthday, sex, email and home address, and
  "Edit details" opens a form to change them (name and birthday are locked once you are verified).
  Emergency contacts on the Safety tab can have a relationship, shown next to the name.
- **First-launch intro and a clearer Terms/Privacy step**: a new passenger now sees four short
  slides (what iPasada does, safety, how to book, how to pay) with Skip and Next/Get started, once
  per device (the "seen" flag is stored on the phone; anyone who has signed in skips it). The
  sign-up consent step is now "Review and accept": plain summaries of the Terms of Service and the
  RA 10173 Privacy Policy, links to the full documents (readable before sign-up at `/legal`, and
  under Account), two separate unticked boxes, and "Agree and continue" stays off until both are
  ticked. The full Terms replace the old "coming soon" note. Works in both apps; the backend now
  records the Terms consent too.
- **Precise location required** (`2bccf19`): if the phone shares only an approximate location, the
  customer app stops and asks for precise location (re-asks on Android, opens Settings on iOS).
  Location is watched at the highest accuracy, and Android may prompt to turn on Google Location
  Accuracy. The system "Precise / Approximate" choice itself cannot be hidden by apps.
- **Account tab redesign** (`191465a`): profile header plus My information, Saved places, Payment
  methods, Ride history, Settings, Privacy, Help, Legal and Delete account screens.
- **Location on a Wi-Fi address** (`5add2de`): opened from `http://<LAN IP>:8081`, the app explains
  that browsers only share location on secure pages and how to fix it, instead of "Location is blocked".
- **Android release builds** (`a9b14e3`): allow http in release APKs and fix empty Reverb settings.
- **Browser location help and dev test location** (`d063c70`): says why the browser has no location,
  and adds a development-only test location.
- **"Where to?" shortcuts** (`9698b88`): Home/Work, saved places, recent drop-offs and a pickup note
  for the driver.
- **Minimal passenger home screen** (`ee8c390`).
- **Sign-up details** (`4083f1c`): split name, strong password, passenger details, new-phone code.
- **Sign-in layout** (`15ba8d4`): centered logo, heading and subtitle.
- **Rename to iPasada** (`ef2fed6`): app names and a typeface.

## 2026-11-28

- **Minimal sign-in screen** in the style of Grab (`2274161`).
- **Premium sign-in screen** for both apps (`8a4ec96`).
