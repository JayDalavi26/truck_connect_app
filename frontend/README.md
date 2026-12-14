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

## Google Maps setup

1. In Google Cloud, enable billing, **Maps JavaScript API** and **Geocoding API**.
2. Create a browser API key restricted to your website's HTTP referrers, for
   example `http://localhost:3000/*` and your deployed HTTPS origin. Add
   `http://127.0.0.1:3000/*` only if you use it, and include that origin in the
   backend's `CORS_ORIGINS` as well.
3. Restrict its API access to the two APIs above. Set
   `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-restricted-browser-key` in
   `frontend/.env.local`, alongside the API URL. Never paste the key into chat
   or commit it. The environment file is git-ignored.
4. Restart development or rebuild production. `NEXT_PUBLIC_*` values are
   browser-visible, not secrets: referrer/API restrictions and quotas are essential.
5. Allow browser location access on HTTPS or localhost. A denied/unavailable
   location can be replaced by an address search or map click/drag.

Pickup defaults to device location for a new booking after Maps loads and the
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

Use **separate browser profiles or a private window**, not two ordinary tabs:
authentication uses browser storage, so ordinary tabs share the same login.
For a tab-scoped test instead, uncheck **Remember me** for both accounts before
signing in; do not mix this with an existing remembered login.

All seeded demo passwords are `Demo@123`.

1. Sign in as `driver@truckconnect.demo`, open the driver dashboard and go online.
   Enable **Use device GPS while online** and allow browser location access.
   Device sharing is opt-in on each dashboard visit. For a manual test, leave
   device GPS disabled and pin
   the driver's position instead. Manual positions expire after five minutes.
2. To test competing drivers, also sign in as `imran.shaikh@truckconnect.demo`
   in another isolated browser/session, go online and share a nearby position.
   Sign in as `customer@truckconnect.demo` in a third isolated session.
3. Choose pickup/destination on the maps, FMCG & Retail and a **3-tonne load**,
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
   The winner's map targets pickup immediately, with a Google driving-directions link.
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

## What is real and what is not

| Backend-persisted | Explicitly simulated or incomplete |
|---|---|
| Customer requests and history | Real payment collection, balance, refunds and payouts |
| Driver online/offline, position updates and atomic accept/decline | Customer-facing live driver tracking and live ETA |
| Reservation conflict checks | City-centre distance/pricing approximation |
| Pickup windows and trip transitions | Exact vehicle dimensions/body compatibility |
| Timestamped journey events | Private document upload and real KYC verification |
| Simulated advance records | Owner fleet edits and many analytics/secondary pages |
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
