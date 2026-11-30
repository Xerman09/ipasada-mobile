# iPasada Rider (iTrike Driver APK) — Mobile Portfolio & LinkedIn Showcase Kit

> **Category:** Driver Mobile Application (Android APK / Expo SDK 58 + React Native 0.88)
> **Repository:** `iTrikeMobile` (`apps/rider` + `packages/shared`)
> **Captured Viewport:** 390 × 844 Mobile (14 full-module screenshots)

---

## 1. Screenshot Gallery

| # | Screen / Module | Preview |
|---|---|---|
| 01 | **Driver Sign-In** (`/sign-in`) — Clean mobile-first authentication supporting password + new-device OTP verification (`+63` mobile number format) and SMS code sign-in. | ![Driver Sign-In](./portfolio_assets/driver_apk/01_rider_sign_in.png) |
| 02 | **Driver Home Dashboard** (`/`) — Real-time command hub displaying online/offline shift status, driver verification state, commission wallet balance, active TODA assignment, and quick queue access. | ![Driver Home Dashboard](./portfolio_assets/driver_apk/02_rider_dashboard.png) |
| 03 | **Live Terminal Queue** (`/queue`) — Geo-fenced FIFO terminal queue monitor showing the driver's live position in line, active terminal details, and real-time WebSocket updates via Laravel Reverb. | ![Live Terminal Queue](./portfolio_assets/driver_apk/03_rider_queue.png) |
| 04 | **Trips & Ride History** (`/trips`) — Chronological log of completed and recent trips with pickup/drop-off routes, ride mode (`iRide` / `weRide`), fare totals, and trip statuses. | ![Trips History](./portfolio_assets/driver_apk/04_rider_trips.png) |
| 05 | **Driver Account Hub** (`/account`) — Rebuilt profile header displaying driver code (`DRV-1XUWIG`), approval badge, star rating, proactive 30-day license/MTOP expiry warnings, and quick links to all driver tools. | ![Driver Account Hub](./portfolio_assets/driver_apk/05_rider_account.png) |
| 06 | **Earnings Breakdown** (`/me/earnings`) — 7-day and 30-day Philippine-timezone financial dashboard detailing daily passengers dropped off, gross fares, platform commission, and exact net take-home pay. | ![Driver Earnings](./portfolio_assets/driver_apk/06_rider_earnings.png) |
| 07 | **My Ratings & Feedback** (`/me/ratings`) — Driver quality scorecard showing overall average rating, 5-to-1 star distribution bars, and the latest 30 anonymized passenger comments. | ![Driver Ratings](./portfolio_assets/driver_apk/07_rider_ratings.png) |
| 08 | **Documents & Tricycle Registry** (`/me/documents`) — Complete compliance overview of LTO Driver's License, TODA membership, MTOP franchise, vehicle body/plate numbers, and document expiry badges. | ![Documents and Tricycle](./portfolio_assets/driver_apk/08_rider_documents.png) |
| 09 | **Driver Emergency Contacts** (`/me/emergency-contacts`) — Manage up to 3 trusted emergency contacts who automatically receive an SMS with a live trip tracking link if the driver triggers SOS mid-trip. | ![Driver Emergency Contacts](./portfolio_assets/driver_apk/09_rider_emergency_contacts.png) |
| 10 | **Driver Help Center** (`/me/help`) — Self-service operational FAQ covering terminal queues, wallet cash-ins, boarding PIN verification, no-show rules, and safety protocols. | ![Driver Help Center](./portfolio_assets/driver_apk/10_rider_help.png) |
| 11 | **My Support Requests** (`/me/support`) — Real-time status tracker for driver-submitted support tickets with direct replies from the iPasada admin team. | ![My Support Requests](./portfolio_assets/driver_apk/11_rider_support.png) |
| 12 | **Contact Support Form** (`/me/support/new`) — Topic-based issue reporting allowing drivers to attach a specific recent trip directly to their support ticket for faster resolution. | ![Contact Support Form](./portfolio_assets/driver_apk/12_rider_support_new.png) |
| 13 | **Terms & Privacy** (`/me/legal`) — Full, plain-language Terms of Service and Philippine Data Privacy Act (RA 10173) policy accessible anytime from the driver app. | ![Terms and Privacy](./portfolio_assets/driver_apk/13_rider_legal.png) |
| 14 | **Interactive FAQ Detail View** (`/me/help`) — Expandable accordion guidance designed for quick, low-friction reading between shifts. | ![Interactive FAQ Detail](./portfolio_assets/driver_apk/14_rider_trip_or_modal.png) |

> **Additional Native-Device Workflows Included in the Codebase:** Multi-step driver onboarding (`profile`, `vehicle`, `documents`, `liveness` camera selfie, `application` status), Pre-Shift Liveness Selfie Modal, Incoming Ride Offer Modal with countdown timer, 4-digit Boarding PIN Verification Modal, Passenger No-Show workflow, and the haptic **Slide-to-Send Driver SOS** card on the Active Trip screen.

---

## 2. LinkedIn Post Variants

### Option 1: Showcase Post (Engaging & Recruiter-Friendly)

🛺 **Building for Everyday Drivers: Meet the iPasada Rider (Driver APK)!** 📱⚡

Great mobility platforms don't just delight passengers—they empower drivers with fair queues, transparent earnings, and real-time safety.

I built **iPasada Rider**, a dedicated Android app (Expo SDK 58 / React Native 0.88) engineered specifically for Filipino TODA tricycle drivers:

✅ **Fair FIFO Terminal Queues** — Geo-fenced check-in and live queue position synced in real time via WebSockets—no favoritism, no queue jumping.
✅ **Transparent Earnings Ledger** — 7-day and 30-day Philippine-time breakdowns showing passengers served, gross fares, commission deducted, and exact net take-home pay.
✅ **Driver-First Safety (Slide-to-Send SOS)** — Haptic-feedback SOS slider right on the active trip screen that alerts the command center with live GPS and texts up to 3 emergency contacts with a live tracking link.
✅ **Proactive Compliance & Document Tracking** — Automatic 30-day expiry warnings for LTO licenses and MTOP franchises, plus built-in ratings analytics and trip-linked support tickets.
✅ **Zero-Friction Onboarding & Anti-Spoof Telemetry** — Liveness selfie checks, boarding PIN verification, and mock-GPS protection baked in.

Built inside an npm monorepo sharing `@itrike/shared` with our Passenger App: **Expo SDK 58 · React Native 0.88 · Expo Router · NativeWind · TypeScript · Zustand · MMKV · Laravel Reverb**

Check out all 14 screens below! 👇
What's the #1 feature you think driver-side apps often overlook?

#ReactNative #Expo #MobileDevelopment #Android #TypeScript #MobilityTech #DriverExperience #PhilippinesTech #SoftwareEngineering

---

### Option 2: Engineering Deep Dive (Technical Architecture & Problem Solving)

🛠️ **Engineering Deep Dive: Architecting a High-Reliability Driver App with Expo SDK 58, MMKV, Background Telemetry & Monorepo Code Sharing**

Building a driver-side mobile app is fundamentally different from a standard consumer app: it runs on budget Android hardware, operates over intermittent provincial cellular networks, and enforces strict geospatial & financial integrity.

Here is how we engineered **iPasada Rider** (`apps/rider` in our `iTrikeMobile` monorepo):

**1. Shared Monorepo Architecture (`@itrike/shared`)**
Rather than duplicating API clients, WebSocket listeners, auth stores, and safety components across Passenger and Driver apps, we structured `iTrikeMobile` as an npm workspace. Components like the haptic **Slide-to-Send SOS** slider (`expo-haptics` + gesture threshold) and typed Sanctum/Reverb clients live in `packages/shared`, cutting cross-app maintenance in half while keeping both apps' UX consistent.

**2. High-Performance Local Persistence with MMKV & Nitro Modules**
Driver shift state, trusted-device flags, and telemetry queues can't afford AsyncStorage serialization bottlenecks. Integrating `react-native-mmkv` (backed by `react-native-nitro-modules`) provides synchronous, sub-millisecond reads/writes for session and shift continuity.

**3. Anti-Spoofing Location & Trusted-Device Security**
To protect fair FIFO terminal queues, the Rider app streams high-accuracy location updates via `expo-location` and `expo-task-manager` while rejecting mocked GPS payloads (verified server-side with `422` enforcement and audit logging). On sign-in, unrecognized devices trigger a mandatory SMS OTP challenge before binding a trusted device token—protecting driver wallets from account takeover.

**4. Resilient Real-Time Dispatch & Timezone-Accurate Ledgers**
WebSocket events from Laravel Reverb push instant ride offers and queue position updates, with automatic reconnect and HTTP polling fallbacks for spotty 4G coverage. Earnings endpoints aggregate strictly by **Philippine Standard Time (UTC+8)** day boundaries so a driver's midnight shift never splits across UTC dates.

Explore the full architecture and engineering breakdown below!

#ReactNative #ExpoRouter #TypeScript #MobileArchitecture #Monorepo #MMKV #WebSockets #FinTech #AndroidDev

---

## 3. Web Portfolio Case Study

### Executive Summary
**iPasada Rider** is the companion Android application for accredited TODA tricycle drivers within the iPasada mobility ecosystem. Built with **Expo SDK 58 and React Native 0.88** inside a shared TypeScript monorepo, it equips drivers with real-time FIFO terminal queuing, structured ride dispatch, boarding PIN verification, transparent earnings/ratings analytics, compliance tracking, and one-slide emergency SOS protection.

### Problem → Solution Narrative
- **The Problem:** Tricycle drivers frequently face disorganized terminal queues, disputed fares, zero digital earnings records, expired permit surprises, and personal safety risks during late-night shifts—while existing ride-hailing apps are built for 4-wheel cars rather than TODA terminal rules.
- **The Solution:** iPasada Rider mirrors real-world TODA workflows while adding digital guardrails: geofenced FIFO queues keep dispatch fair, upfront fare calculation eliminates haggling, 4-digit boarding PINs confirm the right passenger, daily Philippine-time ledgers clarify exact net earnings, and a haptic SOS slider protects drivers on every trip.

### Technology Stack
- **Mobile Framework:** Expo SDK 58, React Native 0.88, React 19, Expo Router (file-based navigation)
- **Styling & UI:** NativeWind 4 (Tailwind CSS), Plus Jakarta Sans, Expo Vector Icons, React Native Reanimated 4
- **State & Storage:** Zustand 5, `react-native-mmkv` (Nitro Modules), Expo SecureStore
- **Device & Telemetry:** Expo Location, Expo Task Manager (background GPS), Expo Camera (liveness & document upload), Expo Haptics, NetInfo
- **Real-Time & Backend:** Laravel 12 REST API (Sanctum), Laravel Reverb WebSockets, shared `@itrike/shared` workspace package

### System Architecture

```mermaid
flowchart TD
    subgraph RiderApp["iPasada Rider App (Expo SDK 58 / apps/rider)"]
        AuthFlow["Auth & Trusted-Device OTP"]
        Onboarding["5-Step Onboarding & Liveness Selfie"]
        QueueUI["FIFO Terminal Queue & Shift Dashboard"]
        TripUI["Active Trip (PIN Verify, No-Show, Slide-to-Send SOS)"]
        AccountUI["Account Hub (Earnings, Ratings, Docs, Support)"]
        Storage["MMKV + SecureStore + Zustand"]
        GPS["Expo Location & Task Manager (Anti-Mock GPS)"]
    end

    subgraph Shared["Shared Monorepo (@itrike/shared)"]
        ApiClient["Typed Axios/Fetch Sanctum Client"]
        ReverbClient["WebSocket Event Subscriber"]
        SosSlider["Shared Haptic SOS Slider"]
    end

    subgraph Backend["Laravel 12 Backend"]
        API["REST API (/api/v1/driver/*)"]
        Reverb["Laravel Reverb (:8080)"]
        DB["MySQL 8.4 Spatial + Redis 7"]
    end

    AuthFlow --> ApiClient
    Onboarding --> ApiClient
    QueueUI --> ReverbClient
    TripUI --> SosSlider
    TripUI --> ApiClient
    AccountUI --> ApiClient
    GPS --> ApiClient
    RiderApp --> Storage
    ApiClient --> API
    ReverbClient --> Reverb
    API --> DB
    Reverb --> DB
```

### Key Engineering Challenges & Solutions

| Engineering Challenge | Root Cause / Constraint | Implemented Solution |
|---|---|---|
| **Driver Safety Parity Without Code Duplication** | Drivers needed the exact same accidental-tap-proof Slide-to-Send SOS experience as passengers without maintaining two divergent gesture implementations. | Extracted the haptic SOS slider (`expo-haptics` + drag threshold) into `packages/shared` so both apps share one battle-tested component with GPS fallback to pickup coordinates. |
| **Account Takeover Protection on Shared Phones** | Drivers occasionally switch phones or share devices at terminals, risking unauthorized access to commission wallets. | Implemented trusted-device verification: password sign-ins from unrecognized devices require an SMS OTP challenge before issuing a trusted session. |
| **Android Release Connectivity & Reverb Config** | Local/staging Android release APKs blocked cleartext HTTP and failed to initialize WebSockets when env vars were empty. | Configured Expo build properties (`expo-build-properties`) for controlled network security and added resilient Reverb configuration guards + HTTP polling fallback. |
| **Accurate Local-Day Earnings Reporting** | UTC server timestamps split late-night Philippine shifts across two calendar days, confusing drivers reconciling cash against commission. | Aggregated `GET /driver/earnings?days=7|30` strictly on Asia/Manila (UTC+8) day boundaries, returning fares, commission, and exact net take-home per day. |
| **Proactive Regulatory Compliance** | Drivers often discover expired LTO licenses or MTOP franchises only after being blocked from queuing. | Surfaced automated 30-day expiry warning banners directly in the Account tab header and per-document expiry badges in `/me/documents`. |
