# TruckConnect: repository assessment and website-first system design

Date: 14 December 2026  
Status: proposed architecture, not an implemented production system  
Scope: customer, driver, fleet-owner, and operations websites for a truck marketplace

Implementation note: the assessment below records the repository before the
first integrated prototype increment. Booking acceptance, scheduled reservations,
persisted trip stages and delivery-code verification have since been added.
The next increment adds Google Maps pins, consented current-location pickup,
nearby-driver broadcasts with atomic acceptance, and separate pickup/delivery codes.
Google navigation opens externally; customer-facing live driver tracking remains absent.
Location selection now defaults to a map-free city/coordinate/GPS picker.
City centres are explicitly approximate. Embedded Google Maps remains optional,
enabled with `NEXT_PUBLIC_ENABLE_GOOGLE_MAPS=true` and a configured browser key.
See the [current prototype and verification guide](../frontend/README.md) for
what can now be exercised and what remains simulated. The production architecture
and later roadmap below remain proposals, not completed features.

## 1. Executive recommendation

Keep the existing Next.js frontend and Java/Spring Boot backend. You have a useful interface prototype and a small, genuinely database-backed booking application. You do not yet have an end-to-end operational transport marketplace.

The next milestone should be **one real shipment completed by two independent users**, with authoritative driver acceptance, correct reservation, verified payment, real location updates, and delivery evidence. More dashboard pages are less important than making that vertical slice reliable.

Build an Uber-like interaction pattern, not a literal passenger-ride clone:

1. Customer enters pickup, drop, cargo, and pickup time.
2. Website recommends suitable vehicle classes and explains the price.
3. Customer requests a vehicle; the platform finds an eligible driver.
4. Driver accepts a time-limited offer.
5. Customer completes the required payment within a short reservation window.
6. Driver arrives, loading is acknowledged, and the trip starts.
7. Customer tracks actual location, with freshness and ETA uncertainty visible.
8. Delivery evidence is recorded; balance collection and settlement happen separately.

For the first version, use **full-truck bookings**, one pickup and one drop, a limited service area, and a small set of non-specialist cargo types. Separate instant and scheduled booking semantics. Do not promise nationwide instant availability.

### The core technical choices

| Problem | Initial recommendation | Add later only when justified |
|---|---|---|
| Application architecture | Modular Spring Boot monolith; Next.js web app | Independently deployed services at measured bottlenecks |
| Durable data | PostgreSQL, Flyway, database constraints | Read replicas and regional partitioning |
| Nearby vehicles | PostGIS geography + GiST index | Redis GEO for a high-write ephemeral location index; H3 for aggregate demand |
| Dispatch | Hard eligibility filters, road ETA, explainable ranking, expiring offers | Sparse batch assignment/min-cost flow |
| Routing | Purchased routing/geocoding adapter with suitable truck coverage | Self-hosted routing if scale, coverage, or licensing warrants it |
| Updates | HTTPS commands + authenticated SSE subscriptions | WebSockets where bidirectional streaming is actually needed |
| Reliability | Short transactions, reservation invariants, idempotency, transactional outbox | Broker-backed consumers as throughput grows |
| Payment | Hosted gateway, server verification, signed webhooks, ledger | More payment methods and split payouts after provider/compliance approval |
| Driver tracking | Foreground mobile website for a controlled pilot | Telematics integration or native background tracking for dependable continuous GPS |
| Optimization | Rules and measurable baselines | Prediction, backhaul optimization, shared-load routing |

These are recommendations, not claims about Uber's proprietary implementation.

## 2. Assumptions and decisions still needing product validation

The repository points to an India-focused goods marketplace: INR amounts, Indian mobile validation, Nagpur defaults, and several intercity routes. This report uses that context as a working assumption, not a finalized business plan.

| Assumption for this design | Why it matters |
|---|---|
| Goods transport, not passenger transport | Cargo compatibility, loading, permits, and delivery evidence become core concepts |
| Responsive website first | Customers can use desktop/mobile; drivers need a mobile-browser workflow |
| Full-truck load initially | Avoids immediately introducing multidimensional capacity sharing and multi-party delivery risk |
| Both immediate requests and scheduled loads are eventual goals | They need different availability and pricing semantics |
| Platform arranges transport; approved providers handle payment processing | Do not accidentally design an unlicensed wallet or escrow product |
| Small team and limited initial market | Favors a modular monolith and managed infrastructure |
| Proposed differentiators are hypotheses | Customer interviews and operating data must establish demand and advantage |

Before accepting real bookings, resolve:

- Launch cities, permitted lanes, operating hours, cargo classes, vehicle classes.
- Whether a driver is independent, an owner employee, or both; who receives settlement.
- Pickup/delivery windows, cancellation terms, loading responsibility, waiting charges.
- Merchant-of-record, tax invoicing, refunds, insurance, and damage-claim responsibilities.
- Whether 20% advance/80% balance is commercially acceptable. It is an existing prototype policy, not necessarily the best business model.
- Whether users want instant dispatch, intercity scheduled procurement, or both. Do not treat intercity freight as if every vehicle can arrive in five minutes.
- What location reliability can honestly be offered with website-only drivers.

No product or production-code behavior has been changed by this analysis.

## 3. What is actually implemented

### 3.1 Architecture and useful foundations

The codebase already has sensible starting boundaries:

- Next.js App Router, React, TypeScript, reusable UI components, role-specific layouts.
- React Hook Form and Zod for forms.
- A centralized frontend API seam.
- Spring Boot controllers/services/repositories organized by domain.
- Spring Security, signed JWTs, password hashing, request validation.
- PostgreSQL schema managed with Flyway.
- Itemized fares recomputed by the server during booking creation.
- Booking-detail ownership checks and admin-route authorization.
- Demo labeling in several screens.

Evidence: [frontend package manifest](../frontend/package.json), [backend build manifest](../backend/pom.xml), [API integration seam](../frontend/src/services/api.ts), [security configuration](../backend/src/main/java/com/truckconnect/security/SecurityConfig.java#L29), [booking service](../backend/src/main/java/com/truckconnect/booking/BookingService.java#L34).

Do not throw these away. The problem is missing authoritative workflows, not the choice of Java or Next.js.

### 3.2 Capability matrix

“Database-backed” below means that the inspected source contains API/database integration; it does not mean a production deployment was exercised.

| Capability | Current evidence | Assessment |
|---|---|---|
| Login/register/current user | API, password encoder, JWT issuance, persistence | Real backend implementation; production account lifecycle still incomplete |
| Role-specific websites | Customer, driver, owner, admin layouts | Useful UX structure; client redirects are not authorization |
| Nearby truck discovery | Available trucks with driver, weight/category filtering, Haversine distance | Database-backed, approximate, not live dispatch |
| Fare estimation | Java calculation and frontend mirror | Server authoritative at create time, but no persisted quote contract |
| Customer booking | Customer-only creation, saved route/cargo/fare | Real persistence |
| Advance payment | Inserts a `SIMULATED` payment, confirms booking | No payment gateway or real funds |
| Customer history | API-backed in connected mode | Useful first slice |
| Driver availability | Browser storage toggle | Not connected to backend availability |
| Driver accept/reject | React state and sample requests | Not a marketplace assignment |
| Trip progress | React-local stage counter | Not persisted or shared with customer |
| Tracking | Booking detail may come from API; SVG progress advances on a timer | No GPS ingestion or actual tracking |
| Owner add/edit/assign | React-local fleet records | Not persisted; not enforced in backend |
| Admin bookings | Backend list plus browser filtering | Real records, but unpaginated |
| Admin KYC decisions | Database update of checklist status | No file upload, document verification, or effective eligibility engine |
| Dashboard metrics | Mixed real booking-derived values and illustrative constants | Not financial or operational reporting |
| Ratings, settlements, complaints, profiles | Several navigation links resolve to phase-two placeholders | Not implemented end to end |
| Notifications | Simulated messages/toasts | No durable notification delivery |
| Automated tests/CI | No source tests or CI configuration found in the inspected tracked-file inventory | Validation infrastructure must be built |

Sources:

- [API mode selection and workflows](../frontend/src/services/api.ts#L14)
- [driver dashboard](../frontend/src/app/driver/dashboard/page.tsx#L36)
- [driver trip component](../frontend/src/components/driver/active-trip.tsx)
- [owner dashboard](../frontend/src/app/owner/dashboard/page.tsx#L45)
- [tracking implementation](../frontend/src/app/customer/tracking/page.tsx#L41)
- [admin dashboard](../frontend/src/app/admin/dashboard/page.tsx#L43)
- [KYC service](../backend/src/main/java/com/truckconnect/kyc/KycService.java#L44)
- [customer placeholder route](../frontend/src/app/customer/[section]/page.tsx)
- [driver placeholder route](../frontend/src/app/driver/[section]/page.tsx)
- [owner placeholder route](../frontend/src/app/owner/[section]/page.tsx)
- [admin placeholder route](../frontend/src/app/admin/[section]/page.tsx)

### 3.3 Current booking sequence

```text
Booking form
  -> save route/cargo in localStorage
  -> fetch available trucks
  -> customer selects a particular truck
  -> save selected truck in localStorage
  -> estimate fare
  -> POST /bookings
       persist REQUESTED booking with that truck and its current driver
  -> POST /bookings/{reference}/advance-payment
       insert SIMULATED payment
       change booking to CONFIRMED
       change truck to ON_TRIP
  -> show confirmation
  -> tracking page animates independently of real travel
```

See [frontend confirmation orchestration](../frontend/src/services/api.ts#L101) and [backend advance handling](../backend/src/main/java/com/truckconnect/booking/BookingService.java#L78).

Important distinction: **there is no driver acceptance between booking creation and confirmation**. The assigned driver is copied directly from the selected truck. The driver dashboard cannot complete this backend booking through its current local-state buttons.

## 4. Highest-priority design gaps

These are static-analysis findings. They describe correctness gaps and likely failure modes, not reproduced runtime incidents or a complete security audit.

### P0: resolve before handling real money or promising transport

1. **Reservation is not concurrency-safe.** Both create and advance processing read availability without an explicit row lock, conditional reservation update, or entity version. Two transactions can observe the same truck as available. An application-level check is not a mutual-exclusion guarantee.
2. **Payment duplication has no database backstop.** The current “does advance exist?” check is separate from insertion; the payments schema has no unique constraint expressing a logical collection or provider event identity.
3. **Driver acceptance is missing.** A payment currently confirms a driver who has not accepted the job.
4. **Future bookings block the truck immediately.** Paying an advance sets a single global `ON_TRIP` flag even for a future pickup date. No time-range reservation exists.
5. **No authoritative trip completion/release.** Inspected controllers do not expose the driver lifecycle needed to move a real booking through loading, transit, delivery, and resource release.
6. **KYC is not an eligibility gate.** Search exposes the truck's verification as a badge but does not require verified documents, current driver online state, or location freshness. Reviewing a checklist does not automatically establish valid truck/driver eligibility.
7. **Payment is simulated.** There is no verified collection, refund, payout, reconciliation, or accounting integration.
8. **Tracking can invent completion.** Timer progress eventually displays “Delivered”; it is not delivery evidence or a persisted transition.
9. **Quote failures can be hidden.** Confirmation catches estimate failures and falls back to local fare calculation. A real checkout must distinguish “cannot obtain a binding price” from a successful estimate.

Evidence: [booking transactions](../backend/src/main/java/com/truckconnect/booking/BookingService.java#L34), [truck search](../backend/src/main/java/com/truckconnect/truck/TruckService.java#L26), [initial database constraints](../backend/src/main/resources/db/migration/V1__schema.sql#L68), [confirmation fallback](../frontend/src/app/customer/confirm/page.tsx#L37), [tracking timer](../frontend/src/app/customer/tracking/page.tsx#L41).

### P1: required for a reliable pilot

- Replace city-centre endpoints with actual addresses, coordinates, access instructions, and time windows.
- Current search takes no booking time window; present availability cannot prove availability tomorrow.
- Enforce cargo suitability server-side: payload, dimensions, body type, handling, restrictions.
- Booking creation does not reapply the discovery radius or a future complete eligibility policy. Centralize eligibility and recheck it at acceptance.
- Persist quote identity/version/expiry; do not rely on matching duplicated Java and TypeScript formulas.
- Split booking creation and payment recovery. If create succeeds and advance fails, the current frontend retry creates another booking rather than resuming the first.
- Introduce idempotent commands and retriable operation status.
- Replace driver and owner browser-only writes with APIs.
- Scope booking/search drafts by authenticated user and clear them on logout. The current storage keys are browser-wide, and logout clears authentication but not all booking drafts.
- Move production sessions away from JavaScript-readable long-lived token storage; enforce authorization in backend and server-side web entry points.
- Implement account verification, recovery, suspension/revocation, admin MFA, and rate limits.
- Prevent demo fallback and sample records from appearing as real success in production.

Sources: [storage keys](../frontend/src/lib/storage.ts), [session storage](../frontend/src/lib/session.ts#L11), [dashboard guard](../frontend/src/components/layout/dashboard-shell.tsx#L28), [create request](../backend/src/main/java/com/truckconnect/booking/BookingDtos.java#L11).

### P2: scale and maintainability

- Truck search loads all available trucks before geographic filtering; it is not an indexed nearby query.
- Admin booking search loads the full booking collection and filters in Java.
- Add pagination and query-side filters before data volume becomes large.
- Current customer payment displays are inferred from booking state/fare, not a payment history API. Do not use them for accounting.
- Consolidate mutable policy/catalog data server-side. The frontend and backend currently duplicate city and pricing assumptions.
- Repair contradictory README statements about mock mode, route guards, API connectivity, and environment-file location when those areas are implemented.
- Add health/readiness endpoints, structured logs, operational metrics, tracing, CI, backup/restore drills, and provider-failure handling.

Sources: [truck repository](../backend/src/main/java/com/truckconnect/truck/TruckRepository.java#L9), [admin search](../backend/src/main/java/com/truckconnect/booking/BookingService.java#L115), [customer payment projection](../frontend/src/app/customer/dashboard/page.tsx#L49), [frontend README](../frontend/README.md), [backend README](../backend/README.md).

## 5. Product model: what should feel like Uber, and what should not

### Familiar interaction

- Address search with map pins.
- Clear vehicle classes, capacity, and comparable itemized prices.
- A primary “Find a truck” action.
- Explicit searching, matched, driver-arriving, loading, and delivery states.
- Driver/vehicle identity after assignment.
- Actual map tracking with support/contact access.
- Clear cancellation and payment status.
- Trip history, invoices, rebooking, and ratings.

### Freight-specific requirements

Truck suitability is more than proximity:

- Payload mass is not the same as gross vehicle weight.
- Volume, longest item, door opening, pallet dimensions, and stackability can disqualify an apparently large enough vehicle.
- Open-body and enclosed trucks are not interchangeable for all goods.
- Reefer, hazardous, high-value, oversized, and temperature-sensitive goods need separate operational capabilities.
- Loading/unloading, detention, access roads, dock hours, permits, and driver rest affect delivery.
- Owner and driver may be different parties.
- A scheduled booking must reserve a time interval and repositioning capacity, not just a date.

Initially reject unsupported specialist loads explicitly rather than offering misleading coverage.

### Recommended differentiator shortlist

These are useful product hypotheses, not claims that no competing platform offers them.

| Feature | User value | Operational/algorithmic requirement | Priority |
|---|---|---|---|
| Cargo-fit recommendation with explanation | Fewer unsuitable trucks and surprise rejections | Hard suitability rules; dimensions and body type | MVP |
| Transparent loading/waiting policy with evidence | Fewer fare disputes | Timestamped events, agreed free time, evidence, approval rules | MVP |
| Delivery evidence and shared shipment timeline | Higher trust for business shippers | Recipient verification, photos/signature where appropriate, immutable audit | MVP |
| Scheduled pickup windows and favorite lanes | More predictable recurring business transport | Reservation calendar, dispatch lead time, saved templates | Next |
| Return-load suggestions | Less empty running; potentially better owner economics | Time/route compatibility and incremental-cost ranking | Later differentiator |
| Reliability-aware vehicle recommendation | Better pickup predictability | Smoothed on-time/completion statistics with cold-start fairness | Next |
| Shared-load option | Lower prices for flexible small shipments | Multidimensional packing + pickup-and-delivery routing + claims operations | Much later |

Avoid building auctions, shared loads, dynamic surge, nationwide service, and machine learning simultaneously.

## 6. End-to-end user journeys

### 6.1 Customer: instant request

1. Enter exact pickup/drop and verify the pins.
2. Enter cargo mass, dimensions or volume, category, declared value, handling needs.
3. Select an eligible vehicle class and service level, not necessarily an individual driver.
4. Receive a versioned quote with expiry, inclusions, and cancellation terms.
5. Create one idempotent booking request.
6. See a real search deadline and cancel option while matching runs.
7. After driver acceptance, see a short payment/reservation deadline.
8. Pay through hosted checkout. A browser redirect alone is not payment confirmation.
9. Track driver arrival, loading, departure, delivery, and payment balance.
10. Receive an invoice/receipt and submit a rating or issue report.

Retain “compare specific trucks” only as a distinct, optional marketplace workflow. Selecting a truck still requires its driver's consent and atomic reservation. Introduce the new auto-match UX behind an explicit feature flag rather than silently changing the existing behavior.

### 6.2 Driver

1. Complete onboarding and obtain eligibility.
2. Select or acknowledge the currently assigned truck.
3. Grant location permission and go online.
4. Server confirms eligible/online status; heartbeat keeps presence fresh.
5. Receive an expiring offer with pickup, cargo, expected trip, earnings, and material terms.
6. Accept or decline. Acceptance can fail if the offer expired or another assignment won.
7. After confirmation, navigate to pickup and report arrival.
8. Acknowledge actual cargo and exceptions; obtain pickup verification.
9. Start trip and transmit location while the website remains active.
10. Record delivery evidence; see settlement state from backend records.

Do not require drivers to operate the interface while driving. Offer interactions and navigation handoff must be designed for stationary use.

### 6.3 Owner

Register vehicle -> upload documents -> invite/associate drivers -> manage assignment calendar -> review bookings and maintenance blocks -> inspect earnings, adjustments, payouts, and disputes.

Owner access is limited to owned fleets and authorized bookings; owner status is not a blanket right to every driver's historical location.

### 6.4 Operations/admin

Review onboarding -> monitor unassigned/late/stale shipments -> perform reasoned, audited reassignment -> handle claims/refunds -> reconcile collections and payouts -> inspect service-level and fairness metrics.

“Admin” should eventually split into support, KYC reviewer, finance, and platform administrator permissions. A support operator should not automatically be able to change payout destinations.

## 7. High-level architecture

```mermaid
flowchart TB
    C[Customer website]
    D[Driver mobile website]
    O[Owner website]
    A[Operations website]
    EDGE[CDN / TLS / reverse proxy / rate limiting]
    WEB[Next.js rendering and web session layer]
    API[Spring Boot modular application]
    DB[(PostgreSQL + PostGIS)]
    JOB[Durable jobs / outbox workers]
    OBJ[Private object storage]
    GEO[Geocoding / truck-suitable routing adapter]
    PAY[Hosted payment / payout provider]
    MSG[SMS / email / web-push adapters]
    CACHE[(Optional Redis: ephemeral cache and fan-out)]

    C --> EDGE
    D --> EDGE
    O --> EDGE
    A --> EDGE
    EDGE --> WEB
    EDGE --> API
    WEB --> API
    API --> DB
    API --> OBJ
    API --> GEO
    API --> PAY
    API --> JOB
    JOB --> DB
    JOB --> MSG
    JOB --> PAY
    API -. when justified .-> CACHE
```

Recommended deployment:

- One public origin; route web pages to Next.js and `/api`/event streams to Spring.
- Use a server-side session/BFF boundary for browser authentication. An opaque, secure, HttpOnly cookie can map to a server-side session and backend credentials.
- Keep streaming endpoints same-origin and authenticated; do not expose bearer tokens in SSE query strings.
- Spring modules own business invariants. Next.js does not calculate the authoritative charge or approve trips.
- PostgreSQL is the source of truth for bookings, assignments, payments, and audit.
- Outbox/job workers run from the same codebase initially; run multiple instances safely with database claims/leases.
- Maps, payments, notifications, and object storage sit behind narrow provider adapters.
- Redis is optional at first. Losing Redis must not create duplicate assignments or erase paid bookings.
- Never keep a database transaction open while calling maps, payment, or SMS APIs.

### 7.1 Backend domain boundaries

| Module | Owns | Existing code to extend |
|---|---|---|
| Identity/access | Sessions, account verification, roles, organization membership | `auth`, `security`, `user` |
| Fleet/compliance | Trucks, capabilities, driver assignment, documents, maintenance | `truck`, `kyc` |
| Catalog/serviceability | Vehicle classes, supported cargo, zones, lane rules | Replace duplicated `CityDirectory`/frontend catalog policy |
| Quotes/pricing | Route-backed quote snapshots, policy versions, adjustments | `pricing` |
| Booking | Customer intent, lifecycle, cancellation, authoritative timeline | `booking` |
| Dispatch | Candidate selection, offers, assignment, reservation expiry | New module |
| Trips/tracking | Trip events, GPS validation, ETA, delivery evidence | New module |
| Payments/accounting | Collections, refunds, ledger, reconciliation, payouts | Extend `payment` |
| Notifications | Durable templates, delivery attempts, preferences | New module |
| Support/trust | Ratings, complaints, incident workflow, audit access | New module |

Use explicit application-service methods for cross-module actions. Do not allow arbitrary controllers to mutate another module's status fields.

### 7.2 Why not microservices now?

The immediate hard problems are consistency, incomplete workflows, and external-provider integration. Splitting them across services would add distributed failure modes before there is evidence of a scaling requirement.

Extract a service when it has a clear independent workload or operational boundary: for example GPS ingestion volume, optimization CPU, or independently owned payment compliance. Keep contracts and outbox events clear now so extraction is possible later.

## 8. State machines: the backbone of correctness

A boolean “paid” and one booking status cannot represent this marketplace.

### 8.1 Booking lifecycle

```text
REQUESTED -> SEARCHING -> PAYMENT_PENDING -> CONFIRMED
                                           -> AT_PICKUP
                                           -> LOADING
                                           -> IN_TRANSIT
                                           -> AT_DROPOFF
                                           -> DELIVERED
                                           -> COMPLETED

SEARCHING -> NO_DRIVER
REQUESTED / SEARCHING -> CANCELLED
PAYMENT_PENDING -> EXPIRED or CANCELLED
CONFIRMED / AT_PICKUP / LOADING -> CANCELLED under policy
Active trip -> incident/exception workflow, not an ordinary cancellation
```

Interpretation:

- `PAYMENT_PENDING`: a driver accepted and a short reservation exists, but the commercial confirmation condition is not met.
- `CONFIRMED`: assignment plus required verified payment or approved credit terms.
- `DELIVERED`: delivery evidence accepted.
- `COMPLETED`: operational closure conditions met; payment/settlement still have their own explicit status.
- A quote is its own entity, not a booking status.
- A scheduled request can enter `SCHEDULED` before its dispatch activation window. It needs a capacity/reservation policy; it must not pretend to have an immediate confirmed driver.

The existing enum cannot be replaced in place without updating database checks, API DTOs, frontend types, filters, and seeded/demo behavior.

### 8.2 Independent state machines

| Entity | Example states |
|---|---|
| Dispatch attempt | OPEN, MATCHED, EXHAUSTED, CANCELLED |
| Offer | PENDING, ACCEPTED, REJECTED, EXPIRED, REVOKED |
| Reservation | HELD, CONFIRMED, RELEASED, EXPIRED |
| Driver presence | OFFLINE, ONLINE, STALE |
| Vehicle operation | IDLE, RESERVED, TO_PICKUP, LOADING, IN_TRIP, MAINTENANCE |
| Collection attempt | CREATED, PENDING, AUTHORIZED, CAPTURED, FAILED, CANCELLED |
| Refund | REQUESTED, PROCESSING, SUCCEEDED, FAILED |
| Payout | NOT_ELIGIBLE, SCHEDULED, PROCESSING, PAID, FAILED |
| Document | NOT_SUBMITTED, PENDING, VERIFIED, REJECTED, EXPIRED, RESUBMISSION_REQUIRED |

Refunds can be partial and multiple; model their amounts and individual identities rather than compressing everything into a single `REFUNDED` flag.

### 8.3 Transition rules

Every command must check:

1. Actor identity and scoped permission.
2. Expected current state/version.
3. Domain preconditions.
4. Valid evidence and time boundaries.
5. Idempotency key.

Persist the state change, audit event, and outbox record in the same transaction. Use server timestamps. A client clock, animated progress indicator, or unsigned payment callback cannot authorize a transition.

Examples:

- Only the accepted driver can report pickup arrival.
- Start requires the correct assignment and pickup acknowledgment.
- GPS arrival is supporting evidence, not proof goods were handed over.
- Delivery needs recipient verification or an approved exception procedure.
- A payment event does not imply the shipment was delivered.
- A dispute can remain open after delivery and hold payout according to policy.

## 9. Core data model

Retain the existing entities but evolve them through new Flyway migrations. Do not edit migrations already applied to shared databases.

### 9.1 Entity map

```text
User --< UserRole / OrganizationMembership >-- Organization
Owner/Organization --< Truck
Driver --< DriverVehicleAssignment >-- Truck
User / Truck --< ComplianceDocument
Truck --< AvailabilityBlock / Reservation
Customer --< Quote --< Booking
Booking --< BookingStop
Booking --< DispatchAttempt --< DispatchOffer
Booking --< AssignmentHistory
Booking --< TripEvent
Booking --< LocationPoint
Booking --< PaymentOrder --< PaymentAttempt
PaymentAttempt --< Refund
Booking --< LedgerTransaction --< LedgerEntry
Owner/Driver --< Settlement --< PayoutAttempt
Booking --< Evidence / Rating / Complaint
Aggregate --< OutboxEvent
Actor --< IdempotencyRecord
```

### 9.2 Important tables and fields

| Table | Important fields and purpose |
|---|---|
| `users` | Account status, verified contact methods, credential/session revision; retain profile data |
| `driver_profiles` | Eligibility, license classes, operating preferences; separate from identity |
| `trucks` | Payload, internal dimensions, volume, body type, supported equipment, compliance state |
| `driver_vehicle_assignments` | Driver/truck relationship with effective intervals and owner authorization |
| `driver_presence` | Heartbeat, session/device identity, online intent, server receipt time |
| `vehicle_locations_current` | Geography point, accuracy, observed/received timestamps, source, sequence |
| `compliance_documents` | Subject, type, private object reference, validity dates, reviewer, decision |
| `quotes` | Immutable route/cargo/class snapshot, currency, line items, policy version, expiry |
| `bookings` | Customer, quote, service level, pickup window, operational state, version |
| `booking_stops` | Sequence, address/point snapshot, contact, arrival/service windows |
| `dispatch_attempts` | Booking, deadline, algorithm version, outcome |
| `dispatch_offers` | Attempt, driver, truck, expiry, state, response time |
| `reservations` | Booking, driver/truck, occupied time range, state, expiry, generation/version |
| `trip_events` | Aggregate version, event type, actor, evidence reference, reason, server time |
| `location_points` | Trip, sequence, point, accuracy, observed/received times; partition when needed |
| `payment_orders` | Logical collection obligation: advance/balance/adjustment, amount, currency |
| `payment_attempts` | Provider order/payment identity, request key, verified state |
| `provider_events` | Unique provider event identity, verification/processing status |
| `refunds` | Source payment, amount, provider identity, lifecycle |
| `ledger_transactions`, `ledger_entries` | Immutable balanced financial movements |
| `settlements`, `payout_attempts` | Beneficiary, eligible earnings, holds, provider payout state |
| `outbox_events`, `jobs` | Durable side effects, attempts, next attempt, claim lease |
| `idempotency_records` | Actor/operation/key, request fingerprint, result identity/status |

Design notes:

- Use stable internal IDs and separate public booking references; references are not authorization secrets.
- Store INR minor units as integer paise for new payment/accounting contracts. The current schema uses whole rupees. Migrate explicitly with unit-named fields, currency, and exact conversion; do not silently reinterpret existing values.
- Use decimal types for mass/dimensions; represent API units explicitly, e.g. `weightKg`, `lengthCm`.
- Store instants in UTC and preserve business time zone for schedules. A date alone cannot represent a pickup window.
- Keep addresses, cargo, accepted terms, and fare snapshots immutable for the booking; later user-profile edits must not change history.
- Unassigned bookings need nullable driver/truck references or a separate assignment entity. Current required foreign keys assume assignment exists at create time.
- Current one-driver/one-truck uniqueness is a present-state shortcut, not assignment history.

### 9.3 Constraints and indexes

Required invariants:

- At most one active assignment per booking.
- No overlapping active resource reservations for a driver or truck.
- Unique offer response semantics; a revoked or expired offer cannot win.
- Unique provider payment/event identifiers.
- One logical advance obligation per booking, but multiple distinguishable retry attempts may exist.
- Refund total cannot exceed verified refundable funds; enforce transactionally under a payment lock.
- Balanced ledger entries per posted transaction and currency.
- Unique idempotency key within actor/operation scope.
- Unique trip event sequence/version and location sequence within producer session.

For immediate dispatch, a unique active-resource guard plus locked eligibility checks can enforce exclusivity. For scheduled reservations, use PostgreSQL `tstzrange` and GiST exclusion constraints on overlapping active ranges, separately for truck and driver; `btree_gist` supports the scalar equality component. Store reservation status explicitly and expire it through transactions/jobs. Do not put a changing `now()` condition into an index predicate.

Reserve loading, travel, unloading, repositioning, and conservative buffer time. Revalidate physical reachability between adjacent scheduled jobs: non-overlapping timestamps alone do not prove a truck can reach the next pickup.

Start with indexes on:

- Current geography point: GiST.
- Presence eligibility/freshness fields, selected using observed query plans.
- Bookings `(customer_id, created_at DESC, id DESC)`.
- Driver/owner assignment lists with status/time.
- Offers `(driver_id, status, expires_at)` and `(attempt_id, status)`.
- Jobs `(status, run_at)`; outbox dispatch status/time.
- Provider event ID, provider payment ID, idempotency scope/key.
- Trip/location `(trip_id, observed_at)` or sequence.

Validate using `EXPLAIN (ANALYZE, BUFFERS)` on realistic, non-sensitive synthetic data. An index is not useful merely because it exists.

## 10. Algorithm selection: there is no single “Uber algorithm”

This product combines geographic search, eligibility, assignment, routing, scheduling, estimation, and accounting. Each needs a different technique.

| Subproblem | Appropriate technique | Why not a more complicated choice immediately? |
|---|---|---|
| Nearby candidate retrieval | Spatial index, bounded-radius query | Full-table Haversine becomes expensive |
| Vehicle suitability | Deterministic constraint filtering | A learned model must not override legal/physical limits |
| One-request dispatch | Road ETA + explainable rank + expiring offers | Simpler to debug and measure |
| Busy-zone multi-request dispatch | Sparse bipartite assignment/min-cost flow | Needs enough simultaneous demand to beat greedy matching |
| Road route | Provider engine; Dijkstra/A* concepts | Road data/restrictions/traffic matter more than inventing a graph solver |
| Delivery ETA | Route time + service/rest time + calibrated corrections | Straight-line speed is not enough |
| Scheduled loads | Time-window feasibility/insertion heuristic | General routing optimization is much harder than immediate matching |
| Return loads | Incremental route cost + time-window constraints | Direction similarity alone is misleading |
| Shared loads | Multidimensional packing + pickup/delivery VRP | Weight-only bin packing is unsafe |
| Ratings/reliability | Bayesian smoothing and exposure monitoring | Raw stars unfairly overreact to tiny samples |
| Price | Versioned deterministic formula first | Uncontrolled demand multipliers damage trust |

### 10.1 Current geographic algorithm

The current backend:

1. Loads all trucks with `AVAILABLE` status and a driver.
2. Filters weight and category in Java.
3. Calculates straight-line distance from the pickup city centre.
4. Keeps trucks within 50 km.
5. Sorts nearest first.

For `N` available trucks, this does approximately `O(N)` filtering/distance work and up to `O(N log N)` sorting, plus transfers records into the application.

Current pickup ETA is approximately `distance / 30 km/h + 10 minutes`. Trip length is `1.3 * straight-line city distance`. Both are prototype approximations.

See [truck search](../backend/src/main/java/com/truckconnect/truck/TruckService.java#L26), [ETA mapping](../backend/src/main/java/com/truckconnect/truck/TruckService.java#L41), [city distance](../backend/src/main/java/com/truckconnect/geo/CityDirectory.java#L23).

### 10.2 Haversine, explained

For latitude `phi` and longitude `lambda`, in radians:

```text
a = sin²((phi2-phi1)/2)
    + cos(phi1) * cos(phi2) * sin²((lambda2-lambda1)/2)

d = 2 * R * atan2(sqrt(a), sqrt(1-a))
R approximately 6371 km
```

Clamp `a` to `[0,1]` in a robust implementation to handle floating-point edge cases.

What it is good for:

- Cheap proximity estimates.
- A geographic prefilter before expensive road routing.
- Point-to-point geofencing where the chosen model is adequate.

What it cannot tell you:

- Which side of a river a truck is on.
- Whether there is an accessible road or legal truck route.
- Traffic, bridge weight limits, height restrictions, loading time, or tolls.

Therefore use straight-line distance to reduce the search space, not to promise arrival or bill exact route distance.

### 10.3 Nearby search: PostGIS first

Represent latest position as `geography(Point, 4326)` and use a GiST index.

Conceptual query:

```sql
SELECT vehicle_id, position, received_at
FROM vehicle_locations_current
WHERE received_at >= :freshness_cutoff
  AND ST_DWithin(position, :pickup_geography, :radius_meters);
```

Join/filter eligibility and capacity and cap the candidate pool. Use longitude before latitude when constructing points. Validate coordinate ranges and coordinate order.

Use a geography-aware nearest-neighbor query or a bounded exact-distance sort after the radius query; verify the query plan. Spatial-query cost depends on distribution and selectivity; it is not a universal guaranteed `O(log N)` operation.

An illustrative progressive search is 3 km -> 8 km -> 15 km -> 30 km, with a service-specific maximum. These are configuration hypotheses, not proven optimal radii. Intercity scheduled loads may need a lane/availability search rather than proximity to today's location.

**Important approximation:** selecting only the geographically closest 30 vehicles can miss a faster road-route vehicle. Test shortlist recall against a larger candidate set and expand near road barriers.

#### Why not H3 as the whole dispatch algorithm?

H3 groups the map into hierarchical cells. It is useful for demand heatmaps, supply summaries, regional batching, and later sharding. Cell neighbors are not road travel times, and cell boundaries require adjacent-cell search. It does not replace suitability, routing, or atomic assignment.

#### Why not Redis GEO immediately?

Redis can help with very frequent current-location updates, but adds freshness synchronization and recovery complexity. It can become an ephemeral candidate cache. PostgreSQL must still validate availability and own the final reservation.

### 10.4 Hard eligibility before scoring

Reject candidates unless all necessary conditions hold:

```text
account active
AND driver online and heartbeat fresh
AND driver/truck assignment valid
AND required documents verified and unexpired
AND vehicle operationally eligible
AND no conflicting reservation for the requested interval
AND current location acceptable for immediate dispatch
AND payload, dimensions, body type, equipment fit
AND cargo/lane/service supported
AND pickup window and preceding/following job feasible
```

Hard constraints must never be traded away for a better rating or price.

Return human-readable rejection categories internally: insufficient payload, stale location, wrong body, time conflict, missing document. Avoid exposing sensitive compliance details to other users.

For dimension fit, aggregate volume alone is insufficient. A long rigid item may not fit even when total cubic volume is small. Start with conservative item/door-dimension checks, permitted orientations, stackability, and manual review for unusual loads. Label this as a suitability recommendation, not certified load engineering.

### 10.5 Ranking eligible candidates

For a shortlist of perhaps 20-40 candidates, request road travel time to pickup, subject to provider limits and cost.

Use an explainable cost in comparable units:

```text
cost(driver, booking) =
    pickup_ETA_minutes
  + alpha * expected_service_failure_probability
  + beta  * excess_capacity_fraction
  - gamma * bounded_waiting_fairness_credit
```

Definitions:

- Failure probability should estimate a clearly defined event, such as an accepted job not completed for driver-attributable reasons.
- `alpha`, `beta`, `gamma` convert the other terms to equivalent cost-minutes.
- Excess capacity is a soft efficiency preference after all fit checks pass.
- Fairness credit is bounded and subordinate to service limits; it is not permission to assign an impractically distant truck.
- Initial failure estimates should use conservative smoothed historical rates, not an unvalidated model.

Illustration only, with fairness omitted:

```text
cost = ETA + 20 * failure_probability + 2 * excess_capacity_fraction

A: ETA 8,  failure 0.02, excess 0.25 -> 8 + 0.4 + 0.5 = 8.9
B: ETA 6,  failure 0.20, excess 0.25 -> 6 + 4.0 + 0.5 = 10.5
C: ETA 11, failure 0.01, excess 0.10 -> 11 + 0.2 + 0.2 = 11.4
```

A wins despite B being nearer. The example explains the trade-off; those weights must be calibrated against real outcomes and policy. Initially, sorting by road ETA with deterministic reliability/fairness tie-breaks may be enough.

Do not use sensitive personal attributes. Do not conflate an unaccepted offer with a broken accepted commitment. Exclude customer cancellations and platform faults from driver-attributable reliability.

Sorting `k` ranked candidates costs `O(k log k)`; network routing latency will often dominate.

### 10.6 Offers and dispatch orchestration

Recommended first policy:

1. Create a durable dispatch attempt and deadline.
2. Fetch eligible candidates and rank them.
3. Offer sequentially to a candidate with a configurable short expiry.
4. On rejection/expiry, advance or expand the pool within the deadline.
5. On acceptance, atomically validate and reserve both driver and truck.
6. Revoke remaining offers and notify both parties through the outbox.
7. On exhaustion, show `NO_DRIVER`, not a fabricated assignment.

A 15-30 second offer and a 60-120 second search deadline are pilot parameters, not SLA promises. Tune based on stationary-driver usability, notification delivery, and conversion. Scheduled jobs can use much longer lead times.

Small-wave offers may reduce latency later, but produce simultaneous-acceptance races. Implement exclusivity first. Never send a citywide broadcast without limits.

All dispatch timers must survive a process restart. A durable job with `run_at`, claim lease, and retry status is safer than an in-memory timer.

### 10.7 Atomic acceptance: more important than clever ranking

Conceptual transaction, not drop-in Java:

```text
BEGIN
  resolve idempotency record and request fingerprint
  lock booking / dispatch attempt
  verify booking still searching and not cancelled
  lock offer and verify pending, owner, generation, expiry
  lock driver and truck resource guards in a consistent order
  expire/release any eligible stale holds transactionally
  recheck compliance, presence, availability and schedule fit
  insert reservation subject to resource uniqueness/exclusion constraints
  record winning assignment and accepted offer
  transition booking to PAYMENT_PENDING
  revoke losing offers
  append trip/audit event and outbox messages
  persist idempotent result identity
COMMIT
```

If two customers target one truck, one transaction must lose with a defined conflict result. If the same driver accepts twice because of a network retry, return the existing result.

Use short pessimistic locks and database constraints for this invariant. Optimistic `@Version` fields are useful for stale screens, but merely adding a version to one entity does not protect every multi-entity race.

Maintain a consistent lock order across acceptance, cancellation, expiry, reassignment, and payment finalization. Retry bounded deadlocks/serialization conflicts when safe. Map uniqueness/exclusion conflicts to a domain conflict, not a generic success.

Expiry jobs must check reservation ID/generation/state under lock so an old timeout cannot release a newer reservation.

### 10.8 When greedy matching becomes inadequate

Suppose two customers request trucks together:

| Pickup ETA in minutes | Truck X | Truck Y |
|---|---:|---:|
| Booking A | 2 | 3 |
| Booking B | 2 | 20 |

If A greedily takes X, B gets Y: total pickup time is 22 minutes. Assign A -> Y and B -> X: total is 5 minutes.

This motivates bipartite assignment:

```text
minimize sum(cost_ij * x_ij) + unserved penalties

each booking has at most one truck
each truck has at most one concurrent booking
x_ij = 0 for infeasible pairs
x_ij in {0,1}
```

- Hungarian algorithm is suitable for a dense one-to-one assignment matrix; typical complexity is `O(n³)` after padding.
- Min-cost flow is convenient for sparse feasible edges, optional unmatched demand, and some capacity structures. Complexity depends on solver/graph; do not quote one universal bound.
- Include dummy/unserved choices rather than forcing an infeasible assignment.
- Partition by overlapping geography/service window with boundary handling.
- Revalidate and reserve solver output because supply may change during optimization.
- Drivers still have to consent; optimizer assignments are proposals until accepted.
- For scheduled intervals or shared loads, plain bipartite matching is insufficient.

Only add micro-batching after replay/simulation demonstrates better service than the simple baseline. A batch window also adds customer waiting latency.

## 11. Routing and ETA: understand the problem before selecting a tool

### 11.1 Dijkstra and A*

A road network is a directed graph:

- Vertex: intersection or road-network node.
- Edge: traversable directed road segment.
- Weight: distance, travel time, or an explicitly defined generalized cost.

Dijkstra repeatedly expands the lowest known accumulated cost. With non-negative edge weights and a binary heap, a common bound is `O((V + E) log V)`.

A* chooses the lowest:

```text
f(node) = g(node) + h(node)
g = cost already traveled
h = lower bound on remaining cost
```

With an admissible heuristic and correct implementation, A* can find an optimal path while exploring fewer nodes. For time routing, straight-line distance divided by a valid upper speed bound can form a lower bound. Real traffic, turn restrictions, time-dependent weights, and vehicle restrictions complicate the model.

These algorithms solve the graph you give them. They cannot compensate for missing bridge restrictions or incorrect road data.

### 11.2 Recommended implementation

Use a routing adapter, not an in-house navigation engine for MVP.

Provider evaluation must include:

- Actual India/launch-lane coverage.
- Vehicle height, mass, axle/body restrictions and restricted-road support.
- Traffic and departure-time support.
- Route matrix availability.
- Geocoding quality and entrance/pin handling.
- Licensing for storage, caching, map display, and attribution.
- Pricing per request/element, quotas, and production availability.

A car-routing API may produce a plausible-looking but unsuitable heavy-truck route. A maps logo does not certify truck routing. If suitable coverage is unavailable, constrain service lanes and use approved/manual route review.

Route matrix APIs compute origin-destination combinations. `k` trucks to one pickup is `k` matrix elements, not a full `k x k` all-pairs problem. Respect element-specific failures and provider quotas.

Do not repeatedly route every candidate on every GPS ping. Cache/refresh only within provider terms, using route profile, origin/destination, time bucket, and material movement as keys/invalidation inputs.

### 11.3 ETA decomposition

```text
pickup ETA =
    current-position-to-pickup routed travel time
  + known readiness/access delay

delivery ETA =
    remaining routed driving time
  + remaining loading/unloading/service time
  + applicable rest/operating-window delays
  + calibrated uncertainty allowance
```

Keep pickup ETA and delivery ETA separate. Intercity delivery cannot be modeled by dividing kilometres by one constant speed.

Start with route-provider estimates plus configurable service times. Later calibrate residuals:

```text
observed_residual = actual_duration - predicted_duration_at_prediction_time
smoothed_residual_t = alpha * observed_residual_t
                    + (1-alpha) * smoothed_residual_(t-1)
```

Update only with comparable completed observations; avoid training on future information.

Segment by lane/time/vehicle class only when sample sizes support it. Use historical residual quantiles for honest ETA ranges; monitor interval coverage and error.

A Kalman filter can help noisy motion estimates under an appropriate model. Hidden Markov map matching can help ambiguous road alignment. Neither belongs in the first version merely to sound sophisticated.

## 12. Website-only tracking design and limitations

### 12.1 Data path

```text
Driver grants geolocation permission
  -> watchPosition callback
  -> client batches/throttles accepted samples
  -> authenticated POST location batch
  -> server validates driver/assignment, coordinates, accuracy, timestamps
  -> persist latest accepted point and selected history
  -> publish tracking update
  -> authorized customer/owner subscribes through SSE
  -> show position + observed time + received time + freshness
```

Sample event:

```json
{
  "eventId": "evt_example",
  "type": "location.updated",
  "bookingReference": "TC-example",
  "aggregateVersion": 18,
  "occurredAt": "2026-12-14T12:00:00Z",
  "data": {
    "latitude": 21.15,
    "longitude": 79.09,
    "accuracyMeters": 18,
    "observedAt": "2026-12-14T11:59:58Z",
    "receivedAt": "2026-12-14T12:00:00Z"
  }
}
```

The payload is illustrative and not an existing API.

### 12.2 Validation and freshness

- Accept only the assigned driver's authorized producer session.
- Validate finite coordinates, allowed ranges, accuracy, and batch size.
- Use per-session sequence numbers and server receipt times; reject duplicate/replayed updates.
- Permit bounded offline upload as history, but do not replace the current position with an old sample.
- Bound clock skew and flag impossible jumps; do not silently “correct” every suspicious sample into a plausible journey.
- Separate “driver chose online” from “driver currently reachable with fresh GPS.”
- Stop dispatching to stale drivers; show the reason to the driver.
- Mark stale tracking prominently. Do not continue simulated travel after updates stop.

Illustrative pilot defaults: upload every 5-10 seconds while moving in an active foreground session, less often while stationary; mark supply stale after a configurable short heartbeat gap and tracking unavailable after a longer gap. Tune on actual devices and battery/network usage. Browser geolocation callbacks are not guaranteed at an exact frequency.

### 12.3 SSE versus WebSocket

Use HTTPS POST for driver commands and location upload. SSE is a simple fit for server-to-customer status/location updates.

Required implementation details:

- Authenticated, authorized per-booking subscriptions.
- Heartbeats, proxy buffering disabled, appropriate idle timeouts.
- Reconnect with event cursor; deduplicate events by ID/version.
- Initial snapshot plus cursor/replay, or subscribe-and-buffer, to avoid a snapshot/subscription race.
- After a replay gap, reload the authoritative snapshot.
- Limit per-user connections and apply backpressure/coalescing to location updates.
- Persist operational events; location delivery can be coalesced because the latest valid point is usually what the map needs.
- With multiple API instances, route committed outbox events through shared fan-out or another reliable delivery mechanism. Sticky sessions alone do not distribute cross-instance updates.
- Explicit polling fallback with visible degraded state if streaming fails.

Use WebSockets if the product later needs substantial bidirectional low-latency interaction. They do not automatically solve persistence, replay, or authorization.

### 12.4 The unavoidable browser limitation

Geolocation requires a secure context and explicit permission. Browsers and mobile operating systems can throttle/suspend background tabs or stop updates when the screen locks. A PWA or service worker does not make continuous background GPS universally dependable.

For a controlled website-only pilot:

- Clearly ask the driver to keep the trip page active.
- Detect visibility/connectivity changes.
- Show tracking health and last update time to driver and customer.
- Provide operational contact and manual status fallbacks.
- Test actual target phones, browsers, and screen-lock behavior.

For a dependable continuous tracking promise, integrate approved telematics or plan a native driver app/background-location solution. Customer and owner experiences can remain websites. Do not promise 24/7 live GPS solely from a foreground browser prototype.

## 13. Pricing and quotes

### 13.1 Existing formula

The current backend computes:

```text
base = INR 1,500
distance_charge = rounded_km * truck_rate_per_km
loading = INR 2,500 if truck capacity >= 9 tonnes, otherwise INR 800
toll = round(distance_km * 2.2)
additional = INR 300
total = sum of the above
advance = round(total * 20%)
remaining = total - advance
```

Sources: [backend fare model](../backend/src/main/java/com/truckconnect/pricing/FareService.java#L12), [frontend mirror](../frontend/src/lib/fare.ts#L4).

This is suitable for a demonstrator, not a general freight tariff. Loading depends on truck capacity rather than actual labor/service; toll is a distance proxy; declared value does not create real insurance.

### 13.2 Target quote model

```text
quoted total =
    base/service minimum
  + routed distance charge
  + agreed travel/time component if applicable
  + loading/unloading services
  + known tolls/permits or explicitly provisional estimates
  + optional approved coverage
  + applicable taxes/fees
  - promotions
```

Separate the customer charge from driver/owner earnings and platform revenue. A commission is not necessarily added on top of customer fare; commercial policy must say how it is allocated.

Persist:

- Quote ID, customer/request scope, expiry.
- Route and vehicle/service profile.
- Cargo and pickup-window fingerprint.
- Currency and exact amount units.
- Line-item amounts, tax rules/version, pricing version.
- Included services, free waiting allowance, provisional charges.
- Cancellation and adjustment terms accepted by the user.

The booking references this snapshot. If it expires or the cargo changes, reprice and obtain explicit consent. Never silently charge a different server amount than the user approved.

### 13.3 Waiting charges

An explainable rule might be:

```text
billable_minutes = max(0, approved_wait_minutes - free_wait_minutes)
waiting_charge = billable_minutes * agreed_rate
```

Define start/stop events, actor confirmation, caps, evidence, and disputes. GPS alone cannot prove the customer caused all waiting.

### 13.4 Dynamic pricing

Do not start with automatic surge. Fixed, versioned lane/class pricing is easier to explain and audit.

If later justified, use smoothed eligible demand/supply, bounded multipliers, minimum sample sizes, cooldowns, and explicit pre-booking disclosure. Never include stale/offline/ineligible trucks in the supply denominator. Avoid rapid price oscillation and never change an accepted quote because demand rose later.

Measure conversion, driver economics, pickup delay, cancellation, and customer complaints together.

## 14. Payments, ledger, and settlement

### 14.1 Recommended MVP payment order

To avoid collecting money for a truck that never accepts:

1. Search and obtain driver acceptance.
2. Create a short, explicit payment-pending hold.
3. Create/reuse a provider order for the required advance.
4. Customer pays through hosted checkout.
5. Server verifies the provider event/payment and finalizes confirmation if the hold is valid.
6. Collect balance according to accepted delivery/credit terms.

Trade-off: the driver is temporarily held while payment completes. Use bounded holds and measure payment abandonment. Authorization-before-dispatch can be considered only where the chosen payment method/provider supports the required authorize/capture semantics; do not assume UPI behaves like a card authorization.

### 14.2 Payment truth

The customer browser may announce “checkout completed,” but only verified server-side provider evidence establishes paid status.

For webhooks:

- Verify signature against the raw body using the selected provider's procedure.
- Persist/deduplicate event identity.
- Validate merchant, booking/order mapping, amount, currency, and payment identity.
- Handle duplicate and out-of-order events.
- Acknowledge promptly after durable intake; process through a controlled worker.
- Reconcile pending/ambiguous states against the provider API.
- Retain auditable processing attempts without logging sensitive payment data.

An old “pending” event must not overwrite a newer verified capture.

### 14.3 Payment/reservation race

If payment succeeds after the hold expired:

- Record the verified collection truth.
- Do not automatically resurrect a reservation assigned elsewhere.
- Attempt only policy-approved recovery/reassignment with explicit consent.
- Otherwise initiate a refund/void workflow and show “refund processing.”
- Escalate unresolved provider failures to operations.

Payment and reservation are separate facts. Their coordination is a small saga, not one database transaction spanning the gateway.

### 14.4 Idempotency

Use idempotency for booking creation, acceptance, payment-order creation, refunds, and delivery commands.

```text
scope = authenticated actor + operation
identity = scope + caller-supplied key
fingerprint = canonical relevant request fields
```

- Same key + same request: return the same operation/result.
- Same key + different request: explicit conflict.
- Request still processing: return operation status; do not launch another collection.
- Timeout: recover by operation/order identity; do not assume failure.

Use provider idempotency/order guarantees where available and your own durable operation identity regardless.

### 14.5 Accounting

Use an immutable double-entry ledger as financial complexity becomes real, not dashboard sums derived from booking state.

Illustrative movements:

```text
Customer collection:
  debit gateway clearing / receivable
  credit customer advance liability

Transport service recognized under approved accounting policy:
  debit customer advance / service receivable
  credit carrier payable
  credit platform fee revenue
  credit applicable tax liabilities

Carrier payout:
  debit carrier payable
  credit bank / gateway clearing
```

Actual entries depend on principal-versus-agent treatment, taxes, contracts, and provider settlement. Have a qualified accountant approve them; this is a design sketch, not tax advice.

Separate gross booking value, captured funds, recognized revenue, carrier earnings, refunds, and cash settled.

For payouts, use provider-supported beneficiaries and approved marketplace flows. Do not call an internal balance “escrow” or promise fund safeguarding without the appropriate legal/provider arrangement.

## 15. Differentiator algorithms in depth

### 15.1 Cargo-fit recommendation

First solve feasibility, then recommend the smallest suitable class or best explainable service trade-off.

```text
eligible classes = classes satisfying:
  payload >= cargo mass
  usable dimensions support each non-divisible item
  usable volume/pallet positions sufficient under packing rules
  compatible body/equipment/cargo policy
  route/access restrictions satisfied
```

Among feasible classes, compare quoted cost, availability, handling risk, and excess capacity. Explain “recommended because your 3-ton enclosed load fits this class,” not just “AI recommended.”

Start with conservative rules and manual review for ambiguous loads. The longest dimension and door opening can matter more than total volume.

### 15.2 Return-load matching

For a truck finishing job A, evaluate candidate job B:

```text
earliest_possible_B_pickup =
    conservative_A_completion
  + A_unloading_if_not_already_in_completion
  + road_time(A_drop, B_pickup)
  + required_rest/buffer
```

Reject if B's pickup window, cargo, truck capability, or subsequent reservations fail.

Then rank by:

```text
incremental_cost =
    added_empty_km * empty_running_cost_per_km
  + added_time * time_cost
  + added_tolls/service costs
  + lateness/risk allowance

incremental_margin = expected_carrier_revenue - incremental_cost
```

Use direction/corridor similarity only as a cheap prefilter. A load “toward home” may still require an unprofitable detour or impossible schedule.

For a single next load, ranked feasible insertion is sufficient. For chains of loads across a fleet, time-expanded networks/min-cost flow or scheduling optimization become relevant. Every recommendation needs acceptance and atomic reservation; never sell a return load based only on predicted completion.

A return-load discount should be funded by verified economics, not a hardcoded percentage.

### 15.3 Shared loads: defer until full-truck operations work

Shared capacity has at least three coupled problems:

1. Multidimensional packing: payload, volume, dimensions, stackability, compatibility.
2. Pickup-and-delivery routing: each load picked up before its drop, with capacity valid on every route segment.
3. Time windows, detour promises, liability, and multi-party evidence/payment.

A first-fit-decreasing weight algorithm may be a useful lower-level heuristic, but it does not solve real loading or routing.

Use a pickup-and-delivery VRP with time windows, bounded solve time, feasible incumbent solutions, and explicit dropped-job penalties. OR-Tools is an option with Java APIs; a separate Python service is not required.

General VRP variants are computationally difficult; heuristic solutions are not guaranteed globally optimal. Keep a safe baseline and never dispatch a solution that fails hard feasibility checks.

### 15.4 Fair ratings and reliability

Raw averages favor small samples. A simple smoothed rating:

```text
smoothed_rating = (n * observed_mean + m * prior_mean) / (n + m)
```

Here `m` is the strength of the prior in equivalent ratings. Tune it; do not choose it to lock out newcomers.

For a binary operational outcome:

```text
estimated_failure_probability = (failures + a) / (eligible_outcomes + a + b)
```

Keep punctuality, cancellation attribution, claims, and star ratings separate. Include recency and uncertainty only with an interpretable policy. Provide an appeal path for harmful incorrect data.

New drivers should receive neutral priors and bounded exposure, not zero opportunity. Monitor assignment exposure and outcomes across relevant non-sensitive operational cohorts.

## 16. Proposed API surface

These are target contracts; most do not exist yet. Keep `/api/v1` compatibility or version intentional breaking changes.

| Area | Endpoint examples |
|---|---|
| Identity | `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `GET /auth/me`, verification/recovery endpoints |
| Catalog | `GET /serviceability`, `GET /vehicle-classes`, `GET /cargo-categories` |
| Quote | `POST /quotes`, `GET /quotes/{id}` |
| Booking | `POST /bookings`, `GET /bookings/{ref}`, `GET /bookings/mine?cursor=...` |
| Cancellation | `POST /bookings/{ref}/cancellations` with reason and expected version |
| Driver presence | `PUT /drivers/me/availability`, `POST /drivers/me/heartbeats` |
| Offers | `GET /drivers/me/offers`, `POST /offers/{id}/accept`, `POST /offers/{id}/reject` |
| Trip | `GET /drivers/me/active-trip`, `POST /bookings/{ref}/events` with a validated event type |
| Tracking | `POST /bookings/{ref}/locations`, `GET /bookings/{ref}/tracking`, `GET /bookings/{ref}/stream` |
| Payments | `POST /bookings/{ref}/payment-orders`, `GET /bookings/{ref}/payments`, `POST /webhooks/payments/{provider}` |
| Fleet | `GET/POST /owner/trucks`, scoped truck updates, assignment and maintenance endpoints |
| Documents | Upload-intent, completion, status, and scoped review endpoints |
| Evidence | Signed upload intent and delivery-evidence submission |
| Finance | Scoped earnings/ledger statements, refunds and payout operations with elevated permissions |
| Support | Ratings, complaints, incident/reassignment operations |

### Example booking request

```http
POST /api/v1/bookings
Idempotency-Key: booking-request-example
Content-Type: application/json

{
  "quoteId": "quote_example",
  "dispatchMode": "AUTO_MATCH",
  "acceptedTermsVersion": "transport-terms-example"
}
```

The quote already contains the validated cargo, route, class, and price snapshot. Bind it to the caller. Do not accept client-supplied total as the amount to collect.

Return a booking reference, machine-readable state, version, relevant deadline, and next permitted actions. A `201 Created` response can identify the durable booking while matching continues asynchronously. Do not keep an HTTP request open for a minute waiting for a driver.

### Error contract

Extend the existing error shape without losing field errors:

```json
{
  "code": "QUOTE_EXPIRED",
  "message": "Your quote expired. Review an updated price before booking.",
  "fieldErrors": {},
  "traceId": "trace_example",
  "retryable": false
}
```

Differentiate invalid input, unauthorized, forbidden, stale version, resource conflict, unsupported route, no supply, provider unavailable, and unknown operation outcome.

Use stable enum codes internally/API-side and localized labels in UI, rather than using display labels as the primary machine state.

## 17. Frontend evolution without a rewrite

Preserve the current visual system and reusable components.

### 17.1 Recommended customer screens

```text
/customer/book
  addresses + pins + cargo + time + fit recommendation
/customer/quotes/{id}
  authoritative price and accepted terms
/customer/bookings/{reference}
  searching / matched / payment / trip timeline
/customer/bookings/{reference}/tracking
  actual map + freshness + ETA + support
/customer/bookings/{reference}/payments
  provider-backed payment/refund history
```

Use the booking reference in the route, not one global “latest booking” object as the identity of the page. A customer must be able to open two bookings in different tabs and recover after reinstalling/clearing browser storage.

### 17.2 Server state versus draft state

- Local component/form state: current unsaved edits.
- User-scoped browser storage: optional recoverable draft, never booking/payment truth.
- Backend: booking, payment, assignment, availability, trip state.
- SSE: a transport for updates, not the database.

Initially reuse the API service and focused hooks. Add a server-state library only when caching/invalidation/retry duplication warrants it; do not add dependencies merely for architectural fashion.

In connected production mode:

- Block checkout if a binding quote cannot be loaded.
- Show explicit error/retry states instead of demo identities or sample routes.
- Resume pending operations by reference/order ID.
- Disable duplicate UI submission, but also enforce idempotency server-side.
- Show “pending verification” for unresolved payment, not “failed” or “paid” by guess.
- Display timestamps and staleness rather than an always-moving marker.
- Use accessible status announcements, keyboard controls, readable mobile tap targets, and non-color-only status indicators.
- Keep maps optional for essential workflows on slow connections.

### 17.3 Driver and owner

Replace the current local handlers with real commands and server-confirmed results. Reload must restore active trip, pending offers, assignment, and earnings.

Driver notifications need a visible offer deadline derived from server time, reconnect recovery, and a clear “offer expired” state. Web push/SMS can improve reachability but are not guaranteed instant delivery.

Owner fleet changes must validate ownership, active-trip constraints, document state, and schedule conflicts in Spring, not only in the form.

## 18. Security, privacy, and compliance design

This section identifies architectural requirements, not a penetration-test result.

- Use TLS everywhere and least-privilege service credentials.
- Remove production reliance on demo identities/seeding/default secrets; obtain secrets from approved secret storage and rotate them.
- Prefer secure HttpOnly browser sessions; set appropriate SameSite policy and implement CSRF defenses for cookie-authenticated state-changing requests.
- Backend authorization must validate the actor's relationship to each booking, vehicle, document, payment, and stream.
- Client role redirects are UX only; add server-side web-entry protection and avoid rendering protected data before authorization.
- Recheck account suspension/credential revision for active sessions. A role embedded in a JWT is not live revocation.
- Verify contact methods; provide secure password reset and rate-limited login/verification flows.
- Require admin MFA and restricted finance/KYC permissions.
- Rate-limit expensive public routing/quote APIs and location ingestion.
- Keep document/evidence objects private; use short-lived scoped signed URLs.
- Validate file size/type, scan uploads, quarantine pending checks, and record access.
- Do not store card details or sensitive payment credentials; use hosted provider flows.
- Share trip locations only with authorized parties and only for justified durations.
- Use hashed, expiring, revocable share tokens if recipient tracking links are introduced; booking reference alone is insufficient.
- Define retention/deletion policies for location, identity documents, evidence, logs, and financial records with legal counsel.
- Keep precise locations, identity numbers, payment payloads, and access tokens out of routine logs.
- Never infer insurance coverage merely from declared goods value.
- Validate applicable Indian transport, tax, privacy, payment, document-processing, and insurance obligations with qualified advisors. This report does not certify compliance.

## 19. Reliability and distributed failure handling

### 19.1 Transactional outbox

Within one database transaction:

```text
change booking/assignment/payment state
+ append domain/audit event
+ append outbox message
```

A worker publishes notifications/stream updates or schedules provider work after commit.

Delivery is generally at least once. Consumers must deduplicate. Do not promise global “exactly once” across browser, database, gateway, and notification systems.

### 19.2 Failure playbook

| Failure | Correct behavior |
|---|---|
| Routing times out | Show quote unavailable or explicitly provisional/manual review; no invented exact fare |
| One route-matrix element fails | Exclude/degrade that candidate explicitly; do not treat missing ETA as zero |
| Driver disconnects before acceptance | Expire offer and continue matching |
| Driver disconnects after assignment | Mark tracking stale, contact driver, apply incident policy; do not blindly sell truck again |
| Two accepts arrive together | One transaction wins; loser gets a defined conflict |
| Customer cancels while driver accepts | Lock/version serialization determines one valid outcome; compensate under policy |
| Payment redirect succeeds but webhook is delayed | Show verification pending; reconcile server-side |
| Payment captured after hold expiry | Preserve collection truth, avoid double assignment, refund/recover explicitly |
| Duplicate webhook | No duplicate financial movement |
| API dies after commit but before response | Client retries the same idempotent operation |
| Worker dies after external side effect | Retry/reconcile by durable external operation identity |
| Notification provider fails | Retry with backoff and jitter; preserve booking state; escalate critical undelivered messages |
| Redis/fan-out fails | Preserve database truth, reconnect/poll with degraded indicator |
| Database unavailable | Reject/queue only where explicitly safe; never confirm transport or money in browser storage |
| GPS stops | Show last known point/time; never animate it to delivery |

### 19.3 Scheduling and jobs

Use durable jobs for offer expiry, payment-hold expiry, scheduled dispatch activation, reconciliation, and notification retry.

- Claim jobs with a bounded lease and transactional updates; `FOR UPDATE SKIP LOCKED` is one useful worker pattern.
- Store attempt count, backoff, next run, and terminal/manual-review states.
- Revalidate state at execution; jobs can be delayed or duplicated.
- Use fencing/generation checks on stale tasks.
- Monitor overdue jobs and outbox lag.
- Never use a process-local timer as the sole representation of a customer deadline.

## 20. Capacity planning, SLOs, and cost controls

The following are **planning assumptions and proposed acceptance targets**, not measured current performance.

### 20.1 Example pilot load

Assume:

- 1,000 online vehicles.
- Location upload every 10 seconds on average during active foreground tracking.
- 1,000 bookings/day.
- 30 road-ETA candidates per dispatch attempt.

Then:

```text
location ingest = 1,000 / 10 = 100 updates/second
24-hour upper-envelope samples = 100 * 86,400 = 8.64 million/day
at 200 bytes/sample payload = about 1.73 GB/day before DB/index/protocol overhead

candidate matrix elements = 1,000 bookings * 30 = 30,000/day
```

Actual sample volume depends on active hours and movement. Repeated dispatch rounds, quote lookups, maps, and rerouting increase provider usage.

At 10,000 simultaneously tracked vehicles with the same frequency, ingest becomes 1,000 updates/second. Measure storage/index write amplification and streaming fan-out before selecting hardware or service extraction.

Do not keep every high-frequency point forever. Retain latest state, short-lived detailed history, and downsample/archive according to operational and legal requirements.

### 20.2 Proposed initial targets

| Metric | Proposed target to validate |
|---|---|
| Booking/history read latency | p95 under 500 ms server-side, excluding client network |
| Quote latency | p95 under 2.5 seconds under normal provider response |
| Dispatch decision compute | p95 under 1 second excluding driver response/provider latency |
| Driver search deadline | Explicit product timeout; initially test 60-120 seconds |
| Fresh-point propagation | p95 under 3 seconds after server accepts a point, while connected |
| Duplicate active assignments | Zero |
| Duplicate collection effect for one logical payment | Zero |
| Unauthorized booking/location access | Zero in authorization test matrix |
| Pilot service availability | Set an explicit business-hours target first; 99.9% is a later operational commitment requiring support and redundancy |

Separately measure road-ETA error, actual matching success, and human acceptance time. Fast API responses do not prove a useful transport service.

### 20.3 Metrics that matter

Operational:

- Request -> offer -> acceptance -> paid confirmation conversion.
- Match success and time-to-match by zone/class/time.
- Pickup punctuality, delivery-window adherence.
- Cancellation attribution and reassignment rate.
- Location freshness and permission-denial rate.
- Empty kilometres and loaded utilization.

Financial:

- Captured funds, outstanding balance, refunds, disputes.
- Provider reconciliation mismatches.
- Carrier earnings, payout age/failures.
- Contribution margin per completed shipment after incentives, provider, support, claims, and mapping costs.

Algorithmic:

- Candidate shortlist recall against a wider reference set.
- Road-ETA calibration and tail error.
- Driver offer exposure, acceptance, wait time, and cold-start opportunity.
- Optimization gain versus baseline, including additional waiting.
- Demand/supply quality, not just counts of registered accounts.

### 20.4 Cost formula

Estimate monthly costs from workload:

```text
application compute + database/storage/backups
+ maps loads + geocoding + route/matrix elements
+ SMS/email/push delivery
+ payment and payout fees
+ document/evidence storage + bandwidth
+ observability
+ operational support and claims
```

Obtain actual provider quotes and current contract terms. Do not assume maps are free because a development key works.

## 21. Deployment and operational design

Initial environments:

- Local development with explicit demo mode.
- Staging with synthetic users, provider sandbox credentials, and isolated storage.
- Production with no automatic mock fallback.

Pipeline:

1. Frontend typecheck and production build.
2. Java compile and focused unit tests.
3. PostgreSQL/PostGIS integration tests using disposable infrastructure.
4. API contract and critical browser-flow tests.
5. Dependency/configuration checks under the organization's approved tooling.
6. Build immutable deployment images.
7. Apply backward-compatible Flyway migrations and deploy.
8. Run health/readiness checks and smoke tests.

Operations:

- Managed PostgreSQL with tested backups and point-in-time recovery where required.
- Define RPO/RTO from business impact; a proposed pilot starting point might be RPO 15 minutes/RTO 2 hours, but only advertise it after restore drills demonstrate it.
- Alert on payment mismatches, double-assignment invariant violations, stuck dispatch, stale active-trip location, and job/outbox backlog.
- Structured logs with trace/booking/operation identifiers but no sensitive payload dumps.
- Graceful shutdown for streaming connections and worker claims.
- Health endpoints must distinguish process alive, ready for commands, and degraded dependencies.
- Do not run irreversible provider work from startup hooks.

Use an expand/backfill/switch/contract migration approach for new quote, money-unit, assignment, and state fields. Keep old readers compatible during deployment; do not assume frontend and backend change at the same instant.

## 22. Repository-specific implementation roadmap

Prioritize deliverable gates rather than promising dates without team size or operating scope.

### Phase 0: stabilize the existing connected prototype

Work:

- Establish explicit demo/staging/production configuration.
- Add focused backend and API tests around booking creation and advance simulation.
- Make current reservation/advance behavior concurrency-safe before further exposure.
- Add idempotent create/resume semantics and visible quote errors.
- Separate simulated payment labeling from real collection contracts.
- Add server-side validation/authorization cases and paginate booking lists.
- Correct directly related setup documentation.

Touchpoints:

- [booking service](../backend/src/main/java/com/truckconnect/booking/BookingService.java)
- [booking repository](../backend/src/main/java/com/truckconnect/booking/BookingRepository.java)
- [payment repository](../backend/src/main/java/com/truckconnect/payment/PaymentRepository.java)
- [frontend API seam](../frontend/src/services/api.ts)
- [confirmation screen](../frontend/src/app/customer/confirm/page.tsx)

Exit gate: simultaneous attempts cannot reserve one truck twice; retries recover the same booking; quote failure is visible. This phase is a safety foundation, not a claim that simulated payments are launch-ready.

### Phase 1: complete one authoritative transport lifecycle

Work:

- Persist owner fleet and driver assignment.
- Implement compliance eligibility and document upload/review lifecycle.
- Implement presence/heartbeat and correct online/offline semantics.
- Create dispatch attempts/offers and atomic acceptance.
- Persist reservation and trip transitions.
- Replace driver local-state buttons with APIs.
- Provide operations recovery/reassignment tools and audit.

Exit gate: two separate browser sessions, customer and driver, complete one persisted shipment; reload/restart preserves state; unauthorized actors cannot advance it.

### Phase 2: real quotes, payment, and honest tracking

Work:

- Real addresses/serviceability, suitable route provider, persisted quote.
- Hosted payment orders, signed webhooks, refunds/reconciliation.
- Real location ingestion and map; SSE updates with stale/offline states.
- Delivery evidence, balance handling, basic ledger/earnings.
- Replace production sample metrics with scoped backend aggregates.

Exit gate: an approved test-mode end-to-end trip survives duplicate webhooks, client timeouts, missing GPS, and provider failures. Production activation additionally needs commercial/compliance approval and controlled real-payment reconciliation.

### Phase 3: controlled website pilot

Work:

- Limited service area, limited cargo, verified fleet, supported hours.
- Device/browser trials, support procedures, cancellation/claim policies.
- Load tests, monitoring, restore drill, finance reconciliation drill.
- Customer feedback and measured unit economics.

Exit gate: agreed pilot success thresholds met for matching, pickup reliability, location freshness, payment reconciliation, and support. Do not expand cities based only on registrations.

### Phase 4: validate differentiated value

Implement one or two:

- Better cargo-fit and transparent detention evidence.
- Scheduled lanes and repeat-booking templates.
- Reliability-aware recommendation and explainability.
- Owner return-load suggestions.

Exit gate: measured improvement versus baseline without unacceptable cancellation, fairness, margin, or support regressions.

### Phase 5: optimize only from evidence

- Busy-zone batch assignment.
- Richer scheduled-job insertion.
- Dedicated tracking infrastructure where needed.
- Better ETA correction and demand forecasting.
- Shared loads only after operational readiness.

## 23. Test plan: verify the exact invariants

### 23.1 Backend unit/domain tests

- Cargo mass/dimension/body exclusions and equality boundary cases.
- Fare rounding, expiry, quote fingerprint changes, and unit conversion.
- Allowed and forbidden transitions by actor.
- Cancellation fee/free-wait boundary conditions.
- Reliability smoothing and attribution.

### 23.2 PostgreSQL/PostGIS integration tests

Use the real database engine for locks, constraints, spatial queries, and time ranges. H2 is not a sufficient substitute for those semantics.

- Two concurrent customers accept/reserve the same truck: exactly one active assignment.
- Same driver targets different trucks/bookings: driver exclusivity remains true.
- Duplicate acceptance with the same key returns the same result.
- Acceptance versus cancellation/expiry is serialized correctly.
- Adjacent half-open reservation ranges are allowed; overlapping ones are rejected.
- Expired job cannot release a renewed reservation.
- Commit plus lost HTTP response is recoverable by the same key.
- Signed webhook duplicate/out-of-order processing cannot double-post.
- Refund races cannot exceed captured refundable funds.
- Spatial boundary, longitude/latitude ordering, and stale location cases.
- Migration/backfill tests for existing rupee-valued data.

Concurrency tests must use separate transactions/connections and assert persisted invariants, not merely call methods sequentially.

### 23.3 Browser end-to-end tests

- Customer request -> independent driver acceptance -> verified test payment -> arrival -> loading -> transit -> delivery.
- Customer refuses expired/new quote; no silent price change.
- Payment abandonment and resumed checkout.
- Refresh, two tabs, logout/account switch, reconnect.
- Location permission denied, GPS stale, no network, locked-screen device trial.
- Unauthorized customer/owner/driver cannot open another shipment or subscribe to its stream.
- Real API errors never render sample success.

### 23.4 Algorithm validation

Use synthetic/replay workloads before a live experiment:

- Compare nearest straight-line, nearest road-ETA, and ranked dispatch.
- Measure match rate, pickup time, cancellations, fairness, routing spend.
- Include rivers, restricted roads, sparse supply, stale GPS, and simultaneous requests.
- For batch assignment compare total cost and maximum individual delay, not just average.
- Verify solver feasibility independently and test timeout behavior with a valid fallback.
- Reject any optimization that violates hard cargo/compliance/reservation constraints.

There is no defensible “best algorithm” claim without these measurements.

## 24. How to study and implement this from scratch

Recommended learning/build order:

1. **HTTP and trust boundaries:** distinguish form state, authenticated actor, API command, and database truth.
2. **Relational modeling:** foreign keys, money units, indexes, immutable snapshots.
3. **Transactions and concurrency:** reproduce a check-then-write race, then fix it with locks and constraints.
4. **State machines:** implement one complete booking transition path.
5. **Geospatial search:** Haversine versus indexed radius versus road ETA.
6. **Dispatch:** one request, expiring offers, acceptance, recovery.
7. **External payments:** asynchronous verification, idempotency, reconciliation.
8. **Tracking:** actual samples, freshness, SSE, reconnection.
9. **Freight operations:** cargo fit, schedules, loading, evidence, disputes.
10. **Optimization:** only then study assignment, min-cost flow, route insertion, and VRP.

The first useful implementation is deliberately unglamorous:

```text
one service zone
+ one/two vehicle classes
+ exact pickup/drop
+ an authoritative quote
+ correct driver acceptance
+ one safe reservation
+ verified payment
+ real, honest tracking
+ delivery evidence
+ recoverable failures
```

That foundation enables differentiated algorithms. A complicated optimizer on top of non-durable browser state does not.

## 25. Evidence and research limits

### Repository work performed

- Inspected source inventory and clean starting worktree.
- Read core backend services, controllers, entities, repositories, initial PostgreSQL schema, build manifest, and documentation.
- Read the frontend API seam, booking/confirmation/tracking flows, driver and owner dashboards, admin views, session/storage helpers, schemas, types, navigation, and phase-two routes.
- Searched backend endpoint declarations and concurrency/streaming-related constructs.
- Checked for tracked source tests and CI configuration; none were found in that inventory.
- Did not treat compiled classes or generated output as proof of running functionality.

### Not performed

- No application launch, real booking, external payment, GPS device test, or runtime load test.
- No dependency installation, production-code edit, schema migration, or deployment.
- No build/typecheck/test execution: this deliverable changes documentation only; frontend dependencies were not present in the inspected workspace.
- No full penetration test, legal compliance review, competitor feature audit, or provider procurement decision.

Thus “implemented” means supported by inspected source; runtime correctness remains to be verified using the tests above.

### External technical references

The following public documentation was consulted for technical behavior, not as evidence of this repository's implementation:

1. [PostGIS ST_DWithin](https://postgis.net/docs/ST_DWithin.html): geography distance uses meters; available spatial indexes can participate in the bounding-box filtering.
2. [Google Routes computeRouteMatrix](https://developers.google.com/maps/documentation/routes/compute_route_matrix): distance/duration for origin-destination combinations, element limits, and per-element errors. This is not an endorsement of heavy-truck suitability.
3. [MDN Geolocation watchPosition](https://developer.mozilla.org/en-US/docs/Web/API/Geolocation/watchPosition): secure-context and permission requirements.
4. [MDN Page Visibility API](https://developer.mozilla.org/en-US/docs/Web/API/Page_Visibility_API): browser background timer/animation throttling.
5. [PostgreSQL 16 range types](https://www.postgresql.org/docs/16/rangetypes.html): time ranges, overlap operations, and exclusion constraints for scheduling.
6. [Stripe webhook documentation](https://docs.stripe.com/webhooks): an example of asynchronous provider-confirmed payment events; implement the exact selected provider's signature and retry protocol.
7. [OR-Tools vehicle routing with time windows](https://developers.google.com/optimization/routing/vrptw): time matrices, service windows, and routing constraints.

Provider coverage, commercial availability, limits, and terms must be revalidated during implementation.

## 26. Final decision summary

**Keep:** Next.js, TypeScript, Spring Boot, PostgreSQL, Flyway, existing UI primitives and useful domain packages.

**Fix first:** reservation races, missing acceptance, non-durable trip state, simulated payment boundaries, hidden quote failures, misleading GPS completion.

**Build next:** one end-to-end authoritative shipment workflow, then real providers and operational recovery.

**Use initially:** PostGIS candidate filtering + road ETA + explainable ranking + short-lived offers + atomic database reservation.

**Differentiate through:** cargo suitability, trustworthy price/evidence, scheduled business transport, and economically sound return loads.

**Defer:** microservices, automatic surge, ML-first matching, shared-load optimization, and claims of continuous browser-only background GPS.
