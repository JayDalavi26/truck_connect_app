# TruckConnect

The project is organized into separate frontend and backend applications.

## Architecture and development direction

See the [repository assessment and website-first high-level design](docs/WEBSITE_HIGH_LEVEL_DESIGN.md) for the current implementation gaps, proposed architecture, dispatch and routing algorithms, data model, and phased development roadmap.

```text
TruckConnect/
├── frontend/   # Integrated Next.js frontend
├── backend/    # Spring Boot REST API
├── .gitignore
└── README.md
```

## Start the backend

For the local prototype without Docker:

```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=local
```

The local profile uses a persistent H2 database. For PostgreSQL setup, see the [backend README](backend/README.md).

## Start the frontend

In another terminal:

```bash
cd frontend
npm ci
cp .env.example .env.local
npm run dev
```

Use `frontend/.env.example` as the template for `frontend/.env.local` and set the API base URL. Location selection defaults to city centres, editable coordinates and device GPS; no Google Maps key is required. City centres are approximate, not exact street addresses. To enable embedded Google Maps later, set `NEXT_PUBLIC_ENABLE_GOOGLE_MAPS=true` and configure a restricted `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` with billing, Maps JavaScript API and Geocoding API enabled. Keep `.env.local` out of version control. See the [location setup guide](frontend/README.md#location-selection-default-no-maps-key-required) and [optional Google Maps setup](frontend/README.md#google-maps-setup-optional-later). Replace backend development credentials before shared or production use.

## Verify the integrated prototype

See the [step-by-step customer and driver verification guide](frontend/README.md#verify-the-customer-driver-journey).
Use separate browser profiles for the customer and driver accounts.

The connected flow is: city/coordinate/GPS pickup and destination ->
request broadcast within 10 km -> one atomic driver acceptance -> simulated advance ->
pickup-code verification -> loading -> transit -> delivery-code verification. It includes
payload-fit guidance, scheduled pickup windows, fare/waiting-policy disclosure
and an illustrative return-load evaluation.

Bookings, location coordinates and driver actions are persisted. Online drivers share a self-reported
position while their dashboard is open. Acceptance opens pickup navigation; pickup
verification unlocks destination navigation. Optional turn-by-turn driving opens
in the external Google Maps website without an API key.
Payments, customer-facing live tracking, insurance and settlements are not production
integrations. Dispatch uses polling and a fixed radius, without automatic offer expiry.
