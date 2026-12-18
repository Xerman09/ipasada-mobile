# Google Play and App Store releases (Phase 41)

The APK downloads (README "Releases and the update popup") keep working. Store builds are a
second way to install the same two apps, with the same app ids:

| App | Android package / iOS bundle id |
|---|---|
| iPasada (passengers) | `ph.itrike.customer` |
| iPasada Rider (drivers) | `ph.itrike.rider` |

These ids are permanent once uploaded to a store. They match the APKs on purpose, so a phone with
the APK can later update from Google Play (see "Signing key" below).

## 1. Accounts (41.1, done by the owner)

- **Google Play Console**: one developer account for both apps. Create the two apps with the
  package names above.
- **Apple Developer Program**: one account. In App Store Connect, create the two apps with the
  bundle ids above. Each gets an Apple id (a number); the store page is
  `https://apps.apple.com/ph/app/<name>/id<number>`.
- On the server, set `APP_STORE_URL_CUSTOMER` and `APP_STORE_URL_RIDER` to those pages. The
  Google Play pages are already set by default.

## 2. Signing key (Android)

Drivers and passengers who installed the APK can only get Play updates if the Play build is signed
with the **same key** as the APKs (the `ANDROID_KEYSTORE_BASE64` secret of the APK workflow).

- When setting up **Play App Signing** for each app, choose to **use your existing app signing
  key** and upload that keystore's key (Play Console walks you through the encryption tool). Do
  not let Google create a new key, or everyone has to uninstall the APK and install again.
- EAS then signs uploads with an *upload key*. Let EAS create one, and register it in Play
  Console as the upload key.

## 3. Building (41.2)

Both apps have a `store` build profile in `eas.json`. It builds an Android App Bundle (.aab) and
an App Store iOS build, talks to the production server, and sets `EXPO_PUBLIC_DISTRIBUTION=store`.

```powershell
node scripts/set-app-version.mjs apps/customer v1.2.3
```

```powershell
cd apps/customer; npx eas-cli build --profile store --platform all
```

- `set-app-version.mjs` sets the version, Android versionCode and iOS build number from the tag
  (v1.2.3 becomes 10203 for both). The update check compares this number, so always stamp it
  before a store build. Use the same tag as the APK release of the same code.
- The `production` environment on expo.dev needs the same `EXPO_PUBLIC_REVERB_APP_KEY` that the APK
  workflow uses.
- iOS settings are in each app's `app.json`: the permission texts, background location for the
  rider app, `ITSAppUsesNonExemptEncryption: false` (the apps only use standard HTTPS) and the
  privacy manifest. If Apple's first upload email lists a missing "required reason", add it to
  `ios.privacyManifests` and build again.
- To check the iOS settings without building: `npx expo config --type introspect` in the app's
  folder shows the Info.plist values. Do not commit an `ios/` or `android/` folder.

### iPhone checks

Run these on a real iPhone with a TestFlight build before submitting, like the Android checks in
`PHONE_CHECKS.md`:

1. **Rider background location.** Accept a ride, choose "Allow While Using App", then accept the
   later "Change to Always Allow" prompt. Lock the phone for 5 minutes during the trip: the
   passenger's map must keep moving. The blue location pill shows at the top while it runs.
2. **Passenger location.** The pickup pin lands where the phone is. Also try with "Precise
   Location" turned off in the iPhone's settings: the pin is then only roughly right, so check
   the passenger can still move it to the real pickup point.
3. **Camera and photos.** Rider pre-shift selfie and terminal QR scan; passenger ID photo, from
   the camera and from the photo library.
4. **Notifications.** The apps do not register for push notifications yet (no Expo or Firebase
   push token is sent), so nothing arrives with the app closed on either platform. Ride updates
   come in while the app is open. Adding push is separate work.
5. **Update popup.** With a lower build installed, add a newer App Store release in the portal:
   the popup says "Open the App Store" and opens the store page.

## 4. Store listings (41.3)

The descriptions, privacy labels and Google's data safety answers are drafted in
`STORE_LISTING.md`.

## 5. After the stores publish a version (41.5)

The stores review each version first, so the portal is told by hand once it is live:

1. Wait until the version shows on the store page (Play can take hours after approval).
2. Portal: **System > App releases > Add a release by hand**, choose **Google Play** or
   **App Store**, type the version. No download link is needed.
3. Apps installed from that store are offered the update and sent to the store page. Mark it
   **Forced** for a security or safety fix, as with APKs.

Store builds never see APK releases, and APK builds never see store releases. Keep publishing APKs
while drivers still use them; the App releases page shows how many phones run each version.
