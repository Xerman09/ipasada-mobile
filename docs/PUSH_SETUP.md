# Turning on push notifications

Push notifications reach a phone while the app is closed: a ride offer for a driver, "your driver is
here" for a passenger. The apps and the server are ready, but they need a **Firebase project**
(free, from Google). Until then the apps work as before and never ask for the notification permission.

Android only for now. An iPhone also needs an Apple push key and a change on the server, which
sends to Android phones only.

Two files come out of Firebase. **Neither goes into git or a chat message.**

| File | What it is | Where it goes |
|---|---|---|
| `google-services.json` | Tells the apps which Firebase project they belong to | The app build |
| Service account key (`...firebase-adminsdk....json`) | Lets the server send. **Secret:** anyone holding it can send notifications as iPasada | The server only |

## 1. Create the Firebase project

Make **two projects**, one for the real apps and one for staging, so a test can never reach a real
passenger. For each:

1. Go to <https://console.firebase.google.com>, **Create a project**. Google Analytics is not needed.
2. **Add app > Android**, twice, with exactly these package names:

   | | Passenger app | Driver app |
   |---|---|---|
   | Real apps | `ph.itrike.customer` | `ph.itrike.rider` |
   | Staging | `ph.itrike.customer.staging` | `ph.itrike.rider.staging` |

3. After adding the second app, download `google-services.json`. That one file covers both apps.
   Skip the console's steps about editing Gradle files; the build does that.
4. **Project settings > Service accounts > Generate new private key.** This is the server's file.

## 2. Give the server its key

See "Push notifications" in `itrike-backend/docs/DEPLOY.md`: copy the key to the server, then set
`FCM_PROJECT_ID` and `FCM_CREDENTIALS`.

## 3. Build the apps with the file

- **GitHub builds:** add the text of the file as a repository secret, `GOOGLE_SERVICES_JSON` for
  the release APKs and `STAGING_GOOGLE_SERVICES_JSON` for the staging ones.
- **EAS builds:** add an environment variable of type **file** named `GOOGLE_SERVICES_FILE` to the
  `preview` and `production` environments, for both apps.
- **On your PC:** save it as `apps/customer/google-services.json` and
  `apps/rider/google-services.json`. Git ignores both. Expo Go cannot receive push notifications;
  use a real build.

A file for the wrong app stops the build and says which package name is missing. Phones need the new
build: an app that is already installed cannot be switched on from the server.

## 4. Check it

Run section 2 of `PHONE_CHECKS.md` on two real phones.

If nothing arrives:

1. On the server, `php artisan itrike:preflight` must show **Push notifications (FCM)** as OK.
2. Queue workers must be running (System > System health): ride notifications are sent by them.
3. On the phone, Settings > Apps > iPasada > Notifications must be on.
4. The phone needs Google Play services. Some Huawei phones have none and get no push.
