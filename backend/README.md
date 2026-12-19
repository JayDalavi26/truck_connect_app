# TruckConnect prototype API (Spring Boot)

Java 21 · Spring Boot 3.4 · PostgreSQL 16 · Flyway · Spring Security with JWT

## Run the backend and frontend

Prerequisites: Java 21 or newer, Maven, Node.js and npm. Open two terminals,
each starting in the repository root (`Truck_Connect/`).

### Terminal 1: backend with local H2 (no Docker required)

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

Leave this terminal running. The API is available at http://localhost:8080/api/v1.

This uses H2 in PostgreSQL compatibility mode and stores data in
`backend/.data/truckconnect.mv.db`. Data survives application restarts. Always
start from `backend/` so the relative database path stays consistent. Do not run
two backend instances against the same local file. Java 21 is the source target;
Lombok 1.18.42 also supports building on the installed Java 25.

### Terminal 2: frontend

Create `frontend/.env.local` if it does not exist, or update the existing file
without overwriting other settings:

```dotenv
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
```

Without this setting the frontend uses mock data instead of the backend database.
For map features, also configure a restricted `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`
using the [frontend map setup guide](../frontend/README.md#google-maps-setup).

From the repository root:

```bash
cd frontend
npm ci
npm run dev
```

Run `npm ci` on first setup or after dependencies change; otherwise just use
`npm run dev`. Open http://localhost:3000. Restart the frontend after changing
`.env.local`, and keep that file out of version control.

Use **Ctrl+C** in each terminal to stop its server. If a server is already running,
use that instance or stop it before starting another.

### Alternative: backend with PostgreSQL

PostgreSQL remains the default when the `local` profile is not active. Instead
of the H2 backend command, run from the repository root:

```bash
cd backend
docker compose up -d        # PostgreSQL on localhost:5432
mvn spring-boot:run         # API on http://localhost:8080
```

Flyway creates the schema, loads demo data, and applies the additive V3 lifecycle and V4 map/dispatch migrations. Existing V1-V3 migrations are unchanged by V4. V3 closes the two historical demo in-transit trips and replaces the fleet-wide `ON_TRIP` reservation flag with dated booking reservations. V4 adds map pins, quoted versus assigned trucks, position timestamps, per-driver declines and pickup verification. Existing imported rows begin with one persisted snapshot event, not an invented complete history. To reset a disposable PostgreSQL database (deletes its data): `docker compose down -v`, then start again.

### Inspect the local database

While the backend is running with the `local` profile, open
http://localhost:8080/h2-console and connect with:

- Driver class: `org.h2.Driver`
- JDBC URL: `jdbc:h2:file:./.data/truckconnect;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE;DEFAULT_NULL_ORDERING=HIGH`
- User name: `sa`
- Password: leave blank

Use the exact URL above to inspect the same database as the application, not H2's
default sample database. Run the backend from `backend/` so the relative file path
stays consistent. For example:

```sql
SELECT id, full_name, email, role FROM users;
SELECT * FROM bookings;
SELECT * FROM trucks;
SELECT * FROM payments;
```

Refresh queries after website actions to see persisted changes. The console allows
SQL writes too; use it only with disposable local demo data. It is enabled only in
the `local` profile, rejects remote browser access, and does not require an API JWT.
Never enable it in shared or production deployments.

## Demo accounts (password `Demo@123`)

`customer@`, `driver@`, `owner@`, `admin@` + `truckconnect.demo`. Other seeded drivers, customers and owners use `firstname.lastname@truckconnect.demo`. Seed passwords are re-hashed with BCrypt on first startup.

## Endpoints (all under /api/v1)

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | /auth/login | public | Email or mobile + password, returns a JWT |
| POST | /auth/register | public | Customer, driver or owner sign-up |
| GET | /auth/me | signed in | Current user |
| GET | /trucks/available?pickup=&weightTons=&category= | public | Verified trucks with online drivers within approximately 50 km; payload-fit, nearest first |
| POST | /fares/estimate | public | Fare breakdown for a truck and route |
| POST | /bookings | customer | Create an unreserved request; optional `Idempotency-Key` header |
| POST | /bookings/{ref}/advance-payment | owning customer | After driver acceptance only, record the **simulated** 20% advance |
| POST | /bookings/{ref}/cancel | owning customer | Cancel Requested/Accepted before any advance; no refund simulation |
| GET | /bookings/mine | customer | My bookings |
| GET | /bookings/{ref} | customer, driver, admin | Booking detail with fare breakdown |
| GET | /driver/workspace | driver | `{online, bookings, location, locationUpdatedAt}`; own trips plus eligible nearby broadcasts |
| PUT | /driver/availability | driver | Body `{ "online": true }`; returns the same workspace |
| PUT | /driver/location | online driver | Body `{ "lat": 21.15, "lng": 79.09 }`; save self-reported position for the assigned truck |
| POST | /driver/bookings/{ref}/accept | eligible driver | Atomically claim a broadcast and reserve the occupied window |
| POST | /driver/bookings/{ref}/reject | eligible driver | Hide a broadcast only for this driver; legacy selected requests are cancelled |
| POST | /driver/bookings/{ref}/progress | assigned driver | Body `{ "status": "At Pickup" }`, sequential lifecycle progression |
| GET | /owner/drivers | owner | All registered drivers: ID, name, city, declared truck category, assigned category/status |
| GET | /owner/trucks | owner | Only the signed-in owner's database fleet and assignments |
| POST | /owner/trucks | owner | Add a truck to the caller's fleet with registration, category, capacityTons and ratePerKm |
| PUT | /owner/trucks/{id}/driver | owning owner | Assign with `{ "driverId": 123 }`; remove with `{ "driverId": null }` |
| GET | /admin/bookings?status=&q= | admin | All bookings, searchable |
| GET | /admin/kyc | admin | KYC review queue |
| PATCH | /admin/kyc/{id} | admin | Approve, reject or request resubmission |

Errors return `{ "message": "...", "fieldErrors": { "field": "..." } }`.

### Owner driver allocation

The owner dashboard lists all database users with the DRIVER role, including
new registrations. Declared truck categories are self-reported, not verified
driving qualifications; the directory also identifies the current assigned
truck category. Only basic allocation fields are exposed, not credentials.
Already-assigned drivers remain visible but cannot be allocated to another truck.
Owners can change only their own trucks; active or scheduled accepted bookings
block assignment changes. Remove an existing assignment before replacing it.
Assignment changes lock driver then truck, persist in the database, and clear the
old position timestamp. The newly assigned driver must share a fresh position
before geographic dispatch. Owners can now add trucks; editing existing trucks
is still not connected.

Truck creation takes, for example:

```json
{"registration":"MH 31 AB 1234","category":"Mini Truck","capacityTons":1.5,"ratePerKm":20}
```

The backend derives ownership from the signed-in user and returns HTTP 201.
Registration is normalized to uppercase and must be unique; duplicate
registrations return 409. Capacity must be greater than zero and at most
40 tonnes with at most two decimal places; the rate is a positive integer
in rupees/km. New trucks are Available, unassigned and Not Submitted for
verification, with no fresh dispatch position. Creation does not approve a
truck for customer discovery; VERIFIED status is still required. A truck
verification/upload workflow is not implemented by this endpoint.

## Booking contract and lifecycle

Creation accepts `truckId`, `pickup`, `destination`, `pickupDate` (`yyyy-MM-dd`), `goodsCategory`, `weightTons`, `goodsValue`, `notes`, and optional `pickupWindowStart` / `pickupWindowEnd` (`HH:mm`, default `09:00` / `11:00`). Times use **Asia/Kolkata**. Dates are limited to today through 30 days ahead, windows must last 30 minutes–4 hours within one day, and an already-ended window is rejected.

The website additionally supplies `pickupLocation` and `destinationLocation`,
each `{lat, lng}`, and `truckCategory` (`Any` or a required category). Both points
must be supplied together, be finite and within latitude/longitude bounds, and
be at least 100 metres apart. Address labels may be up to 300 characters; two
different pins in the same city are supported. These requests are broadcasts.
`truckId` identifies the quote basis, saved separately as `quoted_truck_id`;
`driver_id` and `truck_id` stay null until acceptance. The fare stays unchanged
when another eligible truck wins. City-only legacy calls retain selected-truck
behavior and supported-city validation.

Supported cargo labels: `Industrial Machinery`, `Electronics`, `Furniture & Household`, `Agricultural Produce`, `FMCG & Retail`, `Construction Material`, `Pharmaceuticals`, `Textiles`, `Other`. These are descriptive labels, **not certifications**. Fit checks compare payload weight only. Body dimensions, temperature control, cargo handling, hazardous-goods capability, and loading access are not recorded or inferred.

Send a stable `Idempotency-Key` (1–100 ASCII letters/digits or `._:-`) when creating a request. Retries with that key and identical payload recover the same reference, including its current state; changing the payload returns HTTP 409. Keys are scoped to the customer. Missing pickup times are normalized to defaults. Use a new key when deliberately requesting another truck after rejection or cancellation. CORS permits this header.

```text
Requested → Accepted → Confirmed → At Pickup → Loading → In Transit → At Dropoff → Delivered
     └─────────┴──→ Cancelled (only before the simulated advance)
```

Any eligible nearby driver can accept a broadcast; only the winner may load its
full booking detail or progress it. A decline is per-driver, not global
cancellation. Legacy selected requests retain assigned-driver acceptance and
global rejection. Only the owning customer records the advance/cancels. There is
no offer countdown or automatic expiry. Acceptance reserves the window but records
no money. Going offline stops discovery and new acceptance/payment, but does not
cancel accepted bookings or prevent completion of an existing paid trip.

For broadcasts the simulated advance generates distinct six-digit pickup and
delivery codes. After `At Pickup`, post `{ "status": "Loading", "pickupCode": "123456" }`.
Only successful pickup verification sets `pickupVerified` and exposes
`destinationLocation` to the driver. Before this, the driver gets pickup
coordinates but destination coordinates are null; the destination label is
still visible for offer evaluation. Both codes are always null in driver
responses. The pickup code has its own persistent five-attempt/15-minute lockout.
Destination-map gating is not a claim that the destination address is secret.

Driver pickup progression cannot start before the pickup window. For delivery, post:

```json
{ "status": "Delivered", "deliveryCode": "123456" }
```

The real six-digit code is generated securely when the simulated advance is recorded and is returned **only to the owning customer or admin**. Drivers receive `deliveryCode: null` in every detail/workspace/action response. Imported paid active rows receive a code when the owning customer/admin opens the detail. Five incorrect or malformed code attempts persistently lock verification for 15 minutes; the correct code also cannot bypass that lock. Codes are never logged by the application. Treat the demo database and any client/request logging as sensitive; this is not a production proof-of-delivery system.

`BookingDetail` includes `pickupWindowStart`, `pickupWindowEnd`, `deliveryCode`,
`timeline: [{status, at}]`, `pickupLocation`, `destinationLocation`, `pickupCode`,
`pickupVerified`, `broadcast`, and nullable `customerPhone`. The contact number is
E.164-formatted and supplied only to the assigned driver during an active accepted
trip; unassigned offers, other roles, cancelled and delivered trips receive null.
The driver UI uses it for a `tel:` link. Demo numbers are synthetic and must not
be dialled. Timestamps are persisted ISO instants. Repeating
an already-current progression returns current state without another transition;
duplicate advances never create another payment. Invalid skips return 409.
Workspace includes eligible open broadcasts plus own current/upcoming and recent
closed assignments; other drivers cannot retrieve a claimed booking.

## Scheduling and concurrency

Discovery also accepts optional `pickupDate`, `pickupWindowStart`, `pickupWindowEnd`, and `destination`. If any scheduling parameter is supplied, date and destination are required; omitted times use the same defaults. Legacy unscheduled searches still work, but are not an availability guarantee. The backend rechecks verification, online availability, capacity, route/cargo and overlap at acceptance and advance.

Occupied time is a **planning approximation**: pickup window start through window end + distance at 35 km/h + a two-hour loading/unloading buffer. Distance is pin-to-pin Haversine x 1.3 (city centres for legacy calls), not road routing. Overlapping truck or driver reservations are rejected. Requested bookings do not reserve resources; accepting one competing request can therefore make another unfulfillable. A late unfinished pickup/loading/transit/dropoff continues blocking the resources after its estimated end until delivered. Delivery or unpaid cancellation releases the dated reservation without blocking unrelated future dates.

Broadcast eligibility uses a 10 km straight-line radius, a position saved within
five minutes, online status, verified/available vehicle, sufficient payload,
requested category and no overlapping reservation. The workspace re-evaluates
these conditions, and acceptance rechecks under locks. The frontend polls every
four seconds and shares device position every 30 seconds while online and enabled;
manual positions are also accepted, so this is not authenticated GPS evidence.
Geographic discovery adds `pickupLat`, `pickupLng`, `destinationLat`,
`destinationLng` query parameters and uses the same radius/freshness rules.

Acceptance locks the candidate driver, candidate truck, then the **shared booking
row** with `PESSIMISTIC_WRITE`, refreshes it, checks Requested and atomically writes
the winner. Competing drivers therefore cannot both succeed, even across app
instances; a Java `synchronized` block would not provide that guarantee.
Reservations for the same driver/truck serialize on the same resource rows.
Assigned mutations use driver -> truck -> booking locks. Unassigned customer
mutations only lock the booking; a concurrent assignment is surfaced as a
refresh-and-retry conflict rather than taking resource locks in reverse order.
Creation retries serialize by customer. Database uniqueness additionally enforces
one payment of each logical type per booking and one idempotency key per customer.

## Pricing and waiting policy

All quotes and advances are **simulated**, in whole rupees. The stored quote contains base fare, distance × truck rate, loading, estimated tolls, and a fixed additional charge, with a 20% simulated advance and remaining balance. No payment gateway or actual transfer exists; delivery does not secretly charge the balance.

The quoted fare is fixed for this slice. **No automatic waiting surcharge is calculated or collected**, and the pickup window is a scheduling commitment, not a billing timer. There is no measured waiting clock, GPS arrival evidence, cancellation fee or refund workflow. Customer cancellation after the simulated advance is explicitly disallowed. Real waiting rules, disputes, final settlement and refunds require a future payment/operations workflow.

## Validation

```bash
cd backend
mvn test
mvn package
```

The thirteen H2 integrations run Flyway/JPA validation and exercise ownership,
legacy behavior, duplicate advances, idempotency, scheduling, persisted timelines,
two-driver simultaneous HTTP acceptance (exactly one 200 and one 409), per-driver
decline, eligibility freshness/radius/payload/category, code redaction, and separate
pickup/delivery lockouts. They do not launch a listening server. PostgreSQL has
parallel V3/V4 migrations; execute them against a disposable PostgreSQL instance
before deployment. Live Google Maps is a frontend configuration/verification step.

## Data model

`users` (roles, online status) · `trucks` (owner, driver, verification, last reported
position/time) · `bookings` (pins, quoted/assigned vehicle, goods, window, fare,
status, retry key, pickup/delivery codes and independent attempt state) ·
`booking_declines` · `booking_events` · `payments` · `kyc_documents`.
Money is stored in whole rupees.

## Configuration

| Variable | Default |
|---|---|
| DB_URL / DB_USER / DB_PASSWORD | localhost:5432 / truckconnect / truckconnect |
| JWT_SECRET | development key. **Set your own** (base64, 32+ bytes) outside local use |
| CORS_ORIGINS | http://localhost:3000 |

## Still simulated

Payments are `SIMULATED`; no gateway is called. KYC decisions update the database,
but no documents are uploaded/checked. Drivers self-report positions; there is no
customer-facing continuous tracking, location attestation or road ETA guarantee.
Distance pricing uses Haversine x 1.3, not routed distance. Broadcast filtering
currently scans open requests; a production rollout needs spatial/time indexing,
bounded/paginated candidate queries, expiry, push delivery and operational controls.
Return loads remain demo-only. This is not a production logistics/settlement system.
