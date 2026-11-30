# iPasada Passenger (iTrike Customer APK) — Mobile Portfolio & LinkedIn Showcase Kit

> **Category:** Passenger Mobile Application (Android APK / Expo SDK 58 + React Native 0.88)
> **Repository:** `iTrikeMobile` (`apps/customer` + `packages/shared`)
> **Captured Viewport:** 390 × 844 Mobile (19 full-module screenshots)

---

## 1. Screenshot Gallery

### A. Onboarding, Authentication & Core Ride Experience

| # | Screen / Module | Preview |
|---|---|---|
| 01 | **First-Launch Welcome Intro** (`/welcome`) — 4-slide onboarding showcase introducing iPasada's mission, verified safety features, simple booking flow, and transparent payments (shown once per device). | ![First-Launch Welcome Intro](./portfolio_assets/passenger_apk/01_passenger_welcome.png) |
| 02 | **Passenger Sign-In** (`/sign-in`) — Minimal, Grab-inspired sign-in supporting password + new-device OTP verification and SMS code login, with strong-password sign-up and dual Terms/Privacy consent. | ![Passenger Sign-In](./portfolio_assets/passenger_apk/02_passenger_sign_in.png) |
| 03 | **Interactive 8-Step How-To Tour** (`/` overlay) — Spotlight-dimmed guided walkthrough highlighting pin drop, Home/Work shortcuts, Destination QR scanning, Safety, Account, fare preview, and boarding PIN (localized in English & Filipino). | ![Interactive 8-Step How-To Tour](./portfolio_assets/passenger_apk/03_passenger_howto_tour.png) |
| 04 | **Main Ride & Map Home Screen** (`/`) — Clean, map-first booking interface with high-precision GPS pickup pin, "Where to?" search, Home/Work shortcuts, recent drop-offs, pickup notes, and one-tap Destination QR Scanner. | ![Main Ride & Map Home Screen](./portfolio_assets/passenger_apk/04_passenger_home_map.png) |
| 05 | **Safety Center Tab** (`/safety`) — Dedicated commuter safety hub featuring emergency contact management (with relationship tags), live trip-sharing tools, and rapid emergency escalation. | ![Safety Center Tab](./portfolio_assets/passenger_apk/05_passenger_safety.png) |

### B. Account, Ride History, Discounts & Payments

| # | Screen / Module | Preview |
|---|---|---|
| 06 | **Passenger Account Hub** (`/account`) — Structured profile center providing quick access to ride history, saved places, identity details, 20% fare discounts, payment methods, settings, privacy controls, and support. | ![Passenger Account Hub](./portfolio_assets/passenger_apk/06_passenger_account.png) |
| 07 | **Ride History** (`/me/rides`) — Paginated history of past `iRide` (solo) and `weRide` (shared) bookings showing date, route, fare, applied discount, driver first name, plate number, and rating (with boarding PIN redacted). | ![Ride History](./portfolio_assets/passenger_apk/07_passenger_rides.png) |
| 08 | **Saved Places** (`/me/places`) — Manage frequently visited Home, Work, and custom barangay drop-off pins for one-tap booking directly from the Ride tab. | ![Saved Places](./portfolio_assets/passenger_apk/08_passenger_places.png) |
| 09 | **My Information** (`/me/info`) — Read-only summary of registered identity details (name, mobile, email, birthday, sex, home address), KYC verification tier, and discount status. | ![My Information](./portfolio_assets/passenger_apk/09_passenger_info.png) |
| 10 | **Edit Profile** (`/me/edit`) — Self-service profile editor that automatically locks legal name and birthday once a passenger completes Tier-2 government ID verification. | ![Edit Profile](./portfolio_assets/passenger_apk/10_passenger_edit_profile.png) |
| 11 | **20% Fare Discount Verification** (`/me/discount`) — Statutory Senior Citizen (60+), PWD, and Student discount center where passengers upload ID photos to an encrypted vault and track approval status and validity dates. | ![20% Fare Discount Verification](./portfolio_assets/passenger_apk/11_passenger_discount.png) |
| 12 | **Payment Methods** (`/me/payments`) — Choose a default payment method (Cash, GCash, or Maya) that automatically pre-selects on the fare confirmation screen. | ![Payment Methods](./portfolio_assets/passenger_apk/12_passenger_payments.png) |

### C. Localization, RA 10173 Privacy & Support

| # | Screen / Module | Preview |
|---|---|---|
| 13 | **App Settings & Filipino Localization** (`/me/settings`) — Toggle marketing notifications (opt-in off by default per RA 10173; ride updates stay active) and switch app language between English and Filipino (`en` / `fil`). | ![App Settings & Filipino Localization](./portfolio_assets/passenger_apk/13_passenger_settings.png) |
| 14 | **Privacy & Data Rights (RA 10173)** (`/me/privacy`) — Full transparency dashboard displaying accepted Terms/Privacy versions and timestamps, one-tap JSON personal data export, profile correction, and account erasure. | ![Privacy & Data Rights](./portfolio_assets/passenger_apk/14_passenger_privacy.png) |
| 15 | **Help Center** (`/me/help`) — Passenger self-service guide with "How to use iPasada" tour replay, "Report a problem with a ride", and quick links to support. | ![Help Center](./portfolio_assets/passenger_apk/15_passenger_help.png) |
| 16 | **My Support Requests** (`/me/support`) — Live ticket tracker displaying open/resolved support requests and admin replies (up to 5 concurrent open requests). | ![My Support Requests](./portfolio_assets/passenger_apk/16_passenger_support.png) |
| 17 | **Contact Support Form** (`/me/support/new`) — Categorized issue submission (ride problem, lost item, fare, safety, account) with optional attachment of a recent ride. | ![Contact Support Form](./portfolio_assets/passenger_apk/17_passenger_support_new.png) |
| 18 | **Terms & Privacy Legal Viewer** (`/me/legal`) — Plain-language legal documents available both pre-signup and inside Account settings. | ![Terms & Privacy Legal Viewer](./portfolio_assets/passenger_apk/18_passenger_legal.png) |
| 19 | **Account Erasure Flow** (`/me/delete`) — RA 10173-compliant deletion screen explaining exactly what is erased vs. retained (anonymized), gated by password confirmation and active-ride/unpaid-penalty checks. | ![Account Erasure Flow](./portfolio_assets/passenger_apk/19_passenger_delete_account.png) |

> **Additional In-Trip & Modal Components Included in the Codebase:** Destination Landmark QR Scanner Modal (`expo-camera`), 4-digit Boarding PIN Card, Live Trip Share Button (`/track/{shareToken}`), Post-Ride Star Rating Modal, and Tier-2 KYC Prompt Modal.

---

## 2. LinkedIn Post Variants

### Option 1: Showcase Post (Engaging & Recruiter-Friendly)

📱 **Reimagining Everyday Commutes: Inside the iPasada Passenger App (Android APK)!** 🛺✨

Catching a tricycle shouldn't mean guessing fares, waiting in the rain, or riding without a safety net.

I built the **iPasada Passenger App** (Expo SDK 58 / React Native 0.88) to bring modern ride-hailing polish to hyperlocal Philippine tricycle transit:

✅ **One-Tap Booking & Landmark QR Scanning** — Drop a high-precision pin, tap Home/Work shortcuts, or scan a printed barangay Destination QR poster to pre-fill your ride instantly.
✅ **Built-In Commuter Safety** — 4-digit boarding PINs, live `/track/{token}` trip sharing with loved ones, emergency contacts with relationship tags, and a haptic Slide-to-Send SOS.
✅ **20% Statutory Fare Discounts** — Senior Citizens, PWDs, and Students can submit their ID once via an encrypted vault and automatically receive 20% off every ride.
✅ **English & Filipino + 8-Step Guided Tour** — First-time commuters get a spotlight walkthrough (replayable anytime) and seamless Filipino localization.
✅ **Full RA 10173 Data Privacy Center** — View consent timestamps, download a full JSON copy of your data, or securely erase your account with one password-verified flow.

Tech stack: **Expo SDK 58 · React Native 0.88 · Expo Router · NativeWind · TypeScript · Zustand · React Native Maps / Leaflet · Laravel 12 API**

Scroll through all 19 screens below! 👇
Which commuter feature would make the biggest difference in your daily ride?

#ReactNative #Expo #MobileApp #UXDesign #CommuterSafety #DataPrivacy #TypeScript #PhilippinesTech #Portfolio

---

### Option 2: Engineering Deep Dive (Technical Architecture & Problem Solving)

🛠️ **Engineering Deep Dive: Precision GPS Enforcement, Spotlight Onboarding & RA 10173 Privacy Engineering in React Native (Expo SDK 58)**

Designing a hyperlocal tricycle passenger app for Philippine barangays introduces unique technical constraints—narrow streets where coarse GPS fails, first-time smartphone commuters, and strict **RA 10173 (Data Privacy Act)** requirements.

Here is how we engineered **iPasada Customer** (`apps/customer` in `iTrikeMobile`):

**1. Enforcing High-Precision GPS Across Android, iOS & Web**
In dense subdivisions, Android's "Approximate location" toggle can place a pickup pin blocks away from the passenger. We implemented strict accuracy gating (`expo-location` at highest accuracy): if the OS only grants coarse location, the app halts booking and guides the user to enable Precise Location (re-prompting on Android, deep-linking to Settings on iOS). For cross-platform web previews, we built a dedicated `MapCanvas.web.tsx` Leaflet adapter alongside native `react-native-maps` (`MapCanvas.tsx`) and helpful HTTPS geolocation guidance for LAN testing.

**2. Zero-Dependency Spotlight Onboarding Tour & Localization**
To onboard non-technical commuters without heavy third-party tooltip libraries, we built a custom 8-step spotlight tour overlay that dims the viewport around live UI targets (map pin, Home/Work shortcuts, QR scanner, Safety & Account tabs), persists completion per-account on-device, supports full English/Filipino (`en`/`fil`) switching via Zustand + backend preference sync, and can be replayed anytime from the Help Center.

**3. End-to-End RA 10173 Privacy Engineering**
Compliance isn't just a PDF link. Our Privacy screen (`GET /me/consents`, `GET /me/data-export`, `DELETE /me`) surfaces exact accepted Terms/Privacy versions, streams a downloadable JSON archive of the user's personal data (excluding sensitive raw ID photos and GPS tracks), locks verified name/birthday fields post-Tier-2 KYC, and executes atomic PII erasure—scrubbing personal fields and freeing the mobile number while preserving anonymized financial, SOS, and compliance records (and blocking deletion during active rides or unpaid penalties).

**4. Encrypted 20% Statutory Discount Pipeline**
Senior, PWD, and Student ID uploads go directly into an encrypted private vault on the backend, retaining only the last 4 characters of the ID number, enforcing age (60+ for seniors) and student ID expiration dates (`discount_expires_on`), and syncing live approval/rejection push notifications back to `/me/discount`.

Full architecture flowchart and 19-screen gallery below!

#ReactNative #ExpoSDK #TypeScript #MobileEngineering #Geolocation #DataPrivacy #RA10173 #CleanCode #SoftwareEngineering

---

## 3. Web Portfolio Case Study

### Executive Summary
**iPasada (iTrike Customer)** is a commuter-first Android mobile application built with **Expo SDK 58 and React Native 0.88**. It enables passengers to book accredited local tricycles (`iRide` solo or `weRide` shared), scan physical landmark QR posters, verify drivers with 4-digit boarding PINs, apply statutory 20% fare discounts, share live trips with family, and exercise full RA 10173 data privacy rights.

### Problem → Solution Narrative
- **The Problem:** Daily tricycle commuters face unpredictable pricing, long walks to terminals, safety anxiety during evening rides, and inconsistent honoring of Senior/PWD/Student discounts.
- **The Solution:** iPasada gives passengers a fast, Grab-grade booking experience tailored to local TODAs: upfront fare transparency, high-precision pickup pinning, one-scan landmark QR booking, live public trip tracking, verified 20% discounts, bilingual English/Filipino support, and a transparent privacy & support center.

### Technology Stack
- **Mobile Framework:** Expo SDK 58, React Native 0.88, React 19, Expo Router
- **Styling & Animation:** NativeWind 4 (Tailwind CSS), React Native Reanimated 4, Plus Jakarta Sans, Expo Vector Icons
- **Maps & Camera:** `react-native-maps` (Android/iOS) + `MapCanvas.web.tsx` Leaflet adapter (Web), Expo Camera (Destination QR Scanner), Expo Image Picker (Discount ID upload)
- **State & Persistence:** Zustand 5, Expo SecureStore, NetInfo
- **Real-Time & Backend:** Laravel 12 REST API (Sanctum), Laravel Reverb WebSockets, shared `@itrike/shared` package

### System Architecture

```mermaid
flowchart TD
    subgraph PassengerApp["iPasada Passenger App (Expo SDK 58 / apps/customer)"]
        Onboarding["Welcome Slides & 8-Step Spotlight Tour"]
        Auth["Sign-In / Sign-Up (Strong Password + OTP + Dual Consent)"]
        Booking["Ride Map (Precision GPS, Saved Places, QR Scanner)"]
        ActiveRide["Live Trip (Boarding PIN, Share Link, Rating, SOS)"]
        Account["Account Hub (Rides, 20% Discount, Payments, Privacy, Support)"]
        MapAdapter["Platform Map Layer (Native Maps / Web Leaflet)"]
    end

    subgraph Shared["Shared Monorepo (@itrike/shared)"]
        ApiClient["Typed Sanctum API Client"]
        ReverbClient["Live Trip WebSocket Client"]
        SosSlider["Shared Haptic SOS Slider"]
    end

    subgraph Backend["Laravel 12 Backend"]
        API["REST API (/api/v1/passenger/* & /me/*)"]
        Reverb["Laravel Reverb (:8080)"]
        Vault["Encrypted Document Vault + MySQL 8.4 + Redis 7"]
    end

    Onboarding --> Auth
    Auth --> ApiClient
    Booking --> MapAdapter
    Booking --> ApiClient
    ActiveRide --> ReverbClient
    ActiveRide --> SosSlider
    Account --> ApiClient
    ApiClient --> API
    ReverbClient --> Reverb
    API --> Vault
    Reverb --> Vault
```

### Key Engineering Challenges & Solutions

| Engineering Challenge | Root Cause / Constraint | Implemented Solution |
|---|---|---|
| **Coarse GPS Breaking Barangay Pickups** | Android/iOS "Approximate Location" places pins hundreds of meters off in tight residential streets. | Enforced highest-accuracy location watching (`expo-location`) with explicit precise-location gating (re-prompting on Android, deep-linking to Settings on iOS) plus a dedicated web Leaflet fallback (`MapCanvas.web.tsx`). |
| **Onboarding First-Time Commuters** | Many local commuters are unfamiliar with digital pin-drop booking, QR destination posters, and boarding PINs. | Built a 4-slide first-launch intro plus an 8-step interactive spotlight tour (localized in English and Filipino) stored per-account and replayable anytime from the Help Center. |
| **Statutory 20% Discount Verification & Expiry** | Discounts must prevent fraud while complying with Philippine Senior/PWD/Student rules and protecting sensitive ID photos. | Built `POST /me/discount` uploading IDs to an encrypted private vault, masking all but the last 4 ID characters, validating senior age (60+) and student valid-until dates, and auto-expiring discounts on `discount_expires_on`. |
| **RA 10173 Right to Access & Erasure** | Passengers must be able to inspect consents, export personal data, and delete accounts without corrupting active rides or financial/SOS audit trails. | Built `/me/privacy` + `/me/delete` with consent history, one-click JSON export, Tier-2 KYC field locking, and password-gated PII erasure that refuses deletion during open rides or unpaid penalties. |
| **Bilingual Localization & Preference Sync** | Users expect language and marketing notification preferences to persist across sessions and honor opt-in privacy rules. | Added `locale` (`en`/`fil`) and `notify_promos` (default `false` per RA 10173) synced via `PATCH /me/preferences` and Zustand, translating core navigation, Account, Settings, and onboarding tour seamlessly. |
