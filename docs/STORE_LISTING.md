# Store listings: draft (Phase 41.3)

Text and answers to paste into Google Play Console and App Store Connect. **Draft:** the Filipino
text needs a native speaker's review before it goes live (Phase 34), and the privacy answers must
be checked against the Privacy Policy published at the time.

Still to make (they need the apps running on real phones): screenshots for each store size, the
Play feature graphic (1024 × 500) and an App Store preview video if wanted.

**Before publishing, list only what is switched on in production.** Reviewers test what the
listing promises:
- "call your driver": only once masked calls are live (`CALLS_DRIVER`). Until then, leave the
  words in brackets out.
- "GCash or Maya": only once the online payment gateway is live in production.
- Ads: the Privacy Policy update for ads (version 1.2) is still waiting on a decision; the privacy
  answers below already count ads.

---

## iPasada (passengers): `ph.itrike.customer`

**Category:** Travel (Play: Maps & Navigation also fits). **Content rating:** Everyone / 4+.

### Short description (Play, 80 characters max) / Subtitle (App Store, 30 max)

| | English | Filipino |
|---|---|---|
| Play | Book a tricycle from your local TODA, with fares set by your town. | Mag-book ng traysikel mula sa TODA ninyo, sa pasaheng itinakda ng bayan. |
| App Store | Book your town's tricycles | I-book ang traysikel ng bayan |

### Full description

**English**

iPasada connects you with the tricycles of your town's TODA.

- Book a ride from where you are, or from a terminal. See the fare before you book: it follows
  your town's fare ordinance.
- Watch your tricycle come to you on the map, and share your trip with family.
- Chat with [or call] your driver without showing your number.
- Pay in cash, GCash or Maya.
- Send errands: a driver buys and brings what you need.
- Emergency button on every trip, with your trusted contacts told right away.
- Save places, schedule rides, collect points and rate your driver.

Only drivers approved by their TODA can take rides. Available in towns where iPasada is open.

**Filipino**

Ikinokonekta ka ng iPasada sa mga traysikel ng TODA sa inyong bayan.

- Mag-book mula sa kinaroroonan mo o mula sa terminal. Makikita mo ang pasahe bago mag-book:
  sumusunod ito sa ordinansa ng pasahe ng bayan.
- Panoorin sa mapa ang paparating mong traysikel, at ibahagi ang biyahe sa pamilya.
- Mag-chat [o tumawag] sa driver nang hindi nakikita ang numero mo.
- Magbayad nang cash, GCash o Maya.
- Magpa-errand: bibilhin at ihahatid ng driver ang kailangan mo.
- May emergency button sa bawat biyahe, at agad sasabihan ang mga pinagkakatiwalaan mong contact.
- Mag-save ng lugar, mag-schedule ng biyahe, mag-ipon ng points at i-rate ang driver.

Mga driver lang na aprubado ng kanilang TODA ang makakakuha ng biyahe. Makukuha sa mga bayang bukas
na ang iPasada.

**App Store keywords (100 characters):** `tricycle,traysikel,TODA,pasada,ride,booking,errand,pasahe,commute,Philippines`

---

## iPasada Rider (drivers): `ph.itrike.rider`

**Category:** Travel (Play: Maps & Navigation). **Content rating:** Everyone / 4+.

### Short description / Subtitle

| | English | Filipino |
|---|---|---|
| Play | For TODA tricycle drivers: get rides, queue at the terminal, track earnings. | Para sa mga TODA driver: kumuha ng biyahe, pumila sa terminal, bantayan ang kita. |
| App Store | For TODA tricycle drivers | Para sa mga TODA driver |

### Full description

**English**

iPasada Rider is the driver app for TODA tricycle drivers on iPasada.

- Apply in the app and get approved by your TODA.
- Check in at the terminal and see your place in the queue.
- Get ride and errand requests nearby, with the fare set by your town's ordinance.
- Navigate to the pickup, and keep riders without a phone app informed by text.
- See your earnings, commission and wallet in one place.
- Emergency button on every trip.

Your location is shared during your shift, even with the app in the background, so passengers
can follow their trip and the terminal queue stays accurate. It stops when you go off shift.

**Filipino**

Ang iPasada Rider ang app ng mga TODA tricycle driver sa iPasada.

- Mag-apply sa app at magpaaprubahan sa inyong TODA.
- Mag-check in sa terminal at tingnan ang puwesto mo sa pila.
- Tumanggap ng biyahe at errand sa malapit, sa pasaheng itinakda ng ordinansa ng bayan.
- Mag-navigate papunta sa sundo, at abisuhan sa text ang mga pasaherong walang app.
- Makita ang kita, komisyon at wallet sa iisang lugar.
- May emergency button sa bawat biyahe.

Ibinabahagi ang lokasyon mo habang naka-shift, kahit nasa background ang app, para masundan ng
pasahero ang biyahe at tama ang pila sa terminal. Titigil ito kapag nag-off shift ka.

**App Store keywords:** `tricycle,driver,TODA,rider,pasada,terminal,queue,earnings,traysikel,Philippines`

### Google Play background location declaration (rider only)

Play asks for a short video and a reason for "Allow all the time" location:

> iPasada Rider shares the driver's location during a trip so the passenger can follow the
> tricycle and the terminal queue stays accurate, including when the driver switches to a
> navigation app. Location is only shared while the driver is on shift, and a "trip in progress"
> notification shows the whole time.

Video: go on shift, accept a ride, show the prompt, minimize the app, show the passenger's map
still moving.

---

## Privacy answers (both apps)

What the apps collect, from the code as of Phase 41. **Not used for tracking** (no advertising id,
no data shared with data brokers). Ads in the passenger app are picked by town and rough location
(rounded to about 100 m). Each view and tap is saved with the passenger's account (to count reach
and stop double counting); advertisers only see totals.

| Data | Passenger app | Rider app | Why | Linked to the person |
|---|---|---|---|---|
| Name, phone number | yes | yes | Account, ride contact by masked call or SMS | yes |
| Email, birth date, sex | optional | yes | Account, driver vetting | yes |
| Precise location | yes, while in use | yes, **in the background** during shifts | Pickup, trip tracking, terminal queue | yes |
| Photos (ID, selfie, documents) | ID photo for verification | license, papers, pre-shift selfie | Identity check, safety | yes |
| Messages | ride chat | ride chat | Talking about the ride | yes |
| Payment info | GCash / Maya account hint only | wallet and earnings | Paying fares; card and wallet details stay with the payment provider | yes |
| Purchase history | rides, errands | trips, earnings | App function | yes |
| Contacts | only the trusted contacts the person types in | same | Emergency alerts | yes |
| Crash data, diagnostics | yes (Sentry, personal details removed) | yes | Fixing crashes | no |
| Device id | Android ID / iOS identifier for vendor | same | Limit of 2 accounts per phone, fraud checks | yes |
| Ad interaction (Apple: "Product interaction"; Play: "App interactions") | views and taps | none | Counting ad views and reach | yes |

**App Store "Data Used to Track You":** none.
**Play data safety:** data is encrypted in transit; people can ask for their data to be deleted.

### Account deletion

- Passenger app: in the app (Me > Delete account) and by request.
- Rider app: in the app (Account > Delete account, or "Delete my account" on the application
  screen while still applying). It works once the driver is off shift with no trip or scheduled
  ride, and their wallet is at ₱0; otherwise the app says what to do first.
- Google Play also asks for a web link where people can ask for deletion without the app. Use the
  support page or the Privacy Policy's contact details.

---

## Notes for the store reviewers

Reviewers sign in from abroad and cannot receive a Philippine SMS code, so they use store
reviewer accounts. A store reviewer account signs in on any phone with its number and password
alone; every other account still needs the texted code on a new phone.

1. Make two demo accounts: one passenger and one driver. Never use a real person's account. The
   demo driver must already be approved, with a TODA and a vehicle, or the rider app stops at the
   application screen.
2. In the admin portal, open each account (Passengers > the passenger, or Driver approvals > the
   driver) and press "Make this a store reviewer account" on the card "Store reviewer: signs in
   without the texted code". Only a super admin or a general admin (no staff role) sees it, and
   only driver and passenger accounts can be flagged. Every reviewer sign-in is written to the
   audit trail.
3. Put each account's phone number and password in App Store Connect's "App Review Information"
   (customer app: the passenger; rider app: the driver) and in Play Console's "App access". Say
   that no SMS code is needed.
4. After both stores approve the app, press "Turn off store reviewer" on each account and change
   its password. Flag them again only for the next review.
