# TruckConnect website

Next.js, React, TypeScript, Tailwind CSS, React Hook Form and Zod.

## Run the connected prototype

Start the backend first; the `local` profile uses a persistent H2 database and does not require Docker:

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

In another terminal, from the repository root:

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000. The API URL is `http://localhost:8080/api/v1`.
Restart Next.js after changing environment variables. Production builds also need
the API URL set at build time.

## Location selection (default, no Maps key required)

Pickup, destination, driver position and saved trip locations use a map-free
picker by default. Select a city to apply its approximate city-centre coordinates,
enter latitude/longitude manually, or use device GPS on HTTPS or localhost.
City selections are not exact street addresses. Address text is a label only:
it does not geocode or change coordinates. After editing coordinates or address
text, click **Use entered location**. Both locations need valid coordinates
at least 100 metres apart; for two locations in the same city, use distinct GPS
or manually entered coordinates. Driver matching still uses the saved coordinates
and a 10 km radius, so city centres can affect matching and distance estimates.

No Google script or geocoding requests are made in this mode, even if a Maps key
is present. A new booking attempts device location for pickup; denied GPS does
not prevent manual selection. Driver device sharing remains opt-in.
Saved locations display their address and coordinates instead of a map.
The optional driver directions link opens the external Google Maps website
without an API key; it is separate from the embedded Maps integration.

## Google Maps setup (optional, later)

1. In Google Cloud, enable billing, **Maps JavaScript API** and **Geocoding API**.
2. Create a browser API key restricted to your website's HTTP referrers, for
   example `http://localhost:3000/*` and your deployed HTTPS origin. Add
   `http://127.0.0.1:3000/*` only if you use it, and include that origin in the
   backend's `CORS_ORIGINS` as well.
3. Restrict its API access to the two APIs above. Set
   `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-restricted-browser-key` in
   `frontend/.env.local`, alongside the API URL. Never paste the key into chat
   or commit it. The environment file is git-ignored.
4. Set `NEXT_PUBLIC_ENABLE_GOOGLE_MAPS=true` to switch all location pickers to
   Google Maps. Leave it unset or `false` to keep the map-free picker.
   Restart development or rebuild production. `NEXT_PUBLIC_*` values are
   browser-visible, not secrets: referrer/API restrictions and quotas are essential.
5. Allow browser location access on HTTPS or localhost. A denied/unavailable
   location can be replaced by an address search or map click/drag.

When Google Maps is enabled, pickup defaults to device location for a new booking after Maps loads and the
user grants permission. Both locations must be pinned; same-city routes are
supported, but pins must be at least 100 metres apart. Address and reverse-geocode
requests go to Google. A missing/invalid key is surfaced, not replaced by fake maps.
Driver directions open Google Maps with the target coordinates and current-location
origin; the in-site map shows the target pin, not embedded turn-by-turn routing.

Without an API URL, existing marketing/preview screens remain available, but
the new booking and driver workflows show setup instructions instead of inventing
successful bookings.

The website uses system fonts so builds do not need Google Fonts access. Sample
vehicle photos still use Unsplash; replace these with appropriately licensed
local assets before launch. Unavailable sample photos fall back to a vehicle
illustration without blocking booking.

## Verify the customer-driver journey

Use **separate browser profiles or a private window** for isolated customer and
driver tests, since booking drafts still use shared browser storage.
Login sessions now stay pinned to each tab: signing in as a driver in another
tab does not replace an already-open customer's login. **Remember me for 24 hours**
also restores the latest remembered account in a new tab/browser session.
Without it, the login lasts only for the tab, up to 24 hours. Backend JWTs already
expire after 24 hours; this is not an unlimited sliding session.

All seeded demo passwords are `Demo@123`.

1. Sign in as `driver@truckconnect.demo`, open the driver dashboard and go online.
   Enable **Use device GPS while online** and allow browser location access.
   Device sharing is opt-in on each dashboard visit. For a manual test, leave
   device GPS disabled and pin
   the    driver's position instead using the city/coordinate picker (or the map when
   explicitly enabled). Manual positions expire after five minutes.
2. To test competing drivers, also sign in as `imran.shaikh@truckconnect.demo`
   in another isolated browser/session, go online and share a nearby position.
   Sign in as `customer@truckconnect.demo` in a third isolated session.
3. Select pickup/destination coordinates, FMCG & Retail and a **3-tonne load**,
   with **Any suitable truck** so both demo vehicles qualify. Keep the pickup
   within 10 km of both driver positions. Choose a
   pickup date within the next 30 days and a 30-minute to four-hour pickup window.
   The end must be in the future. For immediate testing, use today's date and a
   window whose start has already passed and whose end is still in the future.
   All pickup windows are interpreted in Asia/Kolkata.
4. Search trucks and compare payload guidance and tariffs. A truck chosen here
   supplies the fare basis, not an exclusive driver assignment. All eligible
   nearby drivers can accept at that saved offer fare. A required category,
   if specified, is enforced for the eventual winning vehicle.
5. Review the server fare and request nearby drivers. The booking page shows
   **Requested**. Copy/bookmark this booking URL.
6. Both drivers should see the request. Try accepting from both: only one
   succeeds; a stale competing attempt gets a conflict. The request disappears
   from the losing driver's next refresh (approximately four seconds).
   The customer sees **Accepted** and the winner's actual vehicle/driver.
   The winner's location display targets pickup immediately, with an optional
   Google driving-directions link.
7. In the customer's browser, simulate the 20% advance. The booking becomes
   **Confirmed**. No real money is moved.
8. The winner marks arrival at pickup. The server prevents this before the
   pickup window starts. Get the **pickup code** from the customer, then verify
   pickup to enter Loading. An incorrect code must fail without revealing
   destination coordinates. Correct verification automatically changes the
   target map/directions to destination. Start transit and mark arrival at delivery.
9. After handover, get the six-digit delivery code from the customer page and
   enter it on the driver's page. An incorrect code must fail. The backend limits
   incorrect attempts; the driver never receives the code in their booking data.
10. Verify **Delivered** in both browsers and reload both pages to verify
    persistence. Delivery does not imply a real final payment or payout.

Additional checks:

- Decline a broadcast: it disappears for that driver only; other eligible
  drivers still see it, and the customer request remains open.
- Cancel an unpaid request from the customer page.
- Go offline: new searches should not offer that driver's vehicle.
- Try an excessive payload or overlapping reservation: backend must reject it.
- Refresh/retry a submitted request: the stored idempotency key prevents duplicate
  creation for that operation.
- Try a future scheduled booking: it is reserved as a time interval rather than
  immediately putting the truck on a physical trip.
- Open the return-load example on the driver dashboard. It explains feasibility
  checks but cannot create or accept a real return load.

An accepted but unpaid request does not yet expire automatically; cancel it
explicitly to release its reservation. Customer cancellation after simulated
advance is not supported in this increment.

## Owner driver assignment

With the API configured, the owner dashboard loads only that owner's database
fleet and all registered drivers, refreshed every four seconds. **Assign Driver**
shows each driver's name, ID, declared truck category, city and assignment status.
Assigned drivers remain visible as disabled options; unknown categories are
explicitly labelled. Category declarations are not licence verification.
Select an unassigned driver and save; reload to check persistence. Removal also
persists. Active/scheduled accepted bookings prevent changes, and assignments to
another owner's fleet or an already-assigned driver are rejected by the server.

New driver registrations appear automatically. After allocation, the driver
must save a fresh dispatch position before receiving geographic requests.
**Add Truck** saves registration, category, capacity and a whole-rupee rate/km
to the database. Duplicate registrations and validation errors keep the dialog
open. New trucks appear unassigned with **Not Submitted** verification; creation
is not verification approval. They require verified status and a fresh assigned
driver position to appear in customer dispatch. Truck verification/upload is
not connected by this creation flow.
**Edit Truck** remains disabled in API mode because editing is not connected;
no local mock trucks or assignments are presented as database saves.
Without an API URL, the original owner preview remains local-only.

## Driver request alerts and pickup verification

The driver dashboard shows an incoming-request popup, one offer at a time.
New offers queue without replacing the current offer. The popup cannot be
dismissed by Escape, backdrop or a close button: accept or decline it.
Click **Enable request sound** once per dashboard visit to allow browser audio.
The generated chime repeats while a request is pending, including during failed
accept/decline attempts. Successful responses, withdrawal/claim by another
driver, going offline or leaving the dashboard stop that request's sound.
Browser autoplay rules, audio permissions, device mute and background throttling
can interrupt it; this is not a system push notification or background guarantee.
Polling still detects requests approximately every four seconds.

After acceptance, **Call customer** opens the device's telephone handler.
The backend supplies the real contact number only to the assigned driver during
the active booking, not to other nearby drivers or after cancellation/delivery.
Demo contacts are synthetic test numbers: do not actually dial them.

The existing pickup-code gate remains server-enforced: customer simulated
advance generates separate pickup and delivery codes, the driver reports arrival
at pickup, and the customer shares the pickup code only at physical handover.
Loading/transit cannot be skipped or entered before correct pickup verification.
Destination coordinates unlock only after verification. Arrival is manually
reported; there is no automatic GPS-arrival detection.

## What is real and what is not

| Backend-persisted | Explicitly simulated or incomplete |
|---|---|
| Customer requests and history | Real payment collection, balance, refunds and payouts |
| Driver online/offline, position updates and atomic accept/decline | Customer-facing live driver tracking and live ETA |
| Owner truck creation, fleet listing, driver directory and saved driver assignments | Owner truck editing and verification/upload workflow |
| Reservation conflict checks | City-centre distance/pricing approximation |
| Pickup windows and trip transitions | Exact vehicle dimensions/body compatibility |
| Timestamped journey events | Private document upload and real KYC verification |
| Simulated advance records | Many analytics/secondary pages |
| Map pins, customer-only pickup/delivery codes and verified handover | Return-load suggestions: illustrative content only |

Dispatch broadcasts within a fixed **10 km** straight-line radius. Drivers must
be online, have a verified available payload/category-compatible vehicle, no
conflicting reservation, and a self-reported position saved within five minutes.
The online dashboard updates device position every 30 seconds; leaving the page,
disabling GPS or going offline stops device updates. Manual pins are supported,
not independently verified GPS evidence. Accepted trips remain visible offline.
Drivers cannot retrieve either code. Destination coordinates are withheld from
driver responses until pickup verification.

Requests refresh by polling, not push notifications. There is no offer
deadline/expiry, automatic radius expansion, final payment, or production
transport guarantee. Fare/range estimates use pin-to-pin Haversine distance
with a 1.3 planning factor, not Google road distance. Broadcasts use the selected
tariff as a fixed saved offer even when a different compatible truck wins.
Old city-only API bookings retain their selected-driver behavior for compatibility.

Payload guidance checks recorded capacity and verification only. It does not
certify dimensions, road access, hazardous-goods capability or insurance.

Waiting policy: no automatic detention charges in this prototype. Extra work
requires a separate agreement and is not silently added to the saved fare.

## Validation

```bash
npm test
npm run typecheck
npm run build
```

The focused tests use Node's built-in TypeScript stripping and require Node
22.18+ (or a newer supported release). No test framework dependency is added.

This increment has eight frontend tests and thirteen H2 backend integrations,
including two simultaneous driver HTTP acceptances (one 200 and one 409),
per-driver decline, location/category/payload eligibility, separate code
redaction/lockouts, and pickup-gated destination coordinates. TypeScript checking
and production build pass. Google Maps live rendering/geolocation still needs a
configured key; no claim of live Google verification is made without it.
Browser checks using synthetic API-created pins confirmed both drivers saw the
offer, acceptance opened pickup directions, a wrong pickup code failed, the
correct code switched directions to destination, and delivery persisted after
reload with eight timeline events. Missing-key notices and 390px mobile layout
were also checked. This does not substitute for testing Google rendering,
address search, pin dragging and device positioning after key configuration.
PostgreSQL runtime execution remains unverified; backend integration tests use H2.

See the [backend README](../backend/README.md) for backend tests, API contracts,
database profiles and safety limitations, and the
[high-level design](../docs/WEBSITE_HIGH_LEVEL_DESIGN.md) for future architecture.
