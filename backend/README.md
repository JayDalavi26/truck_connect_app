# TruckConnect API (Spring Boot)

Java 21 · Spring Boot 3.4 · PostgreSQL 16 · Flyway · Spring Security with JWT

## Run it

```bash
cd backend
docker compose up -d        # PostgreSQL on localhost:5432
mvn spring-boot:run         # API on http://localhost:8080
```

Flyway creates the schema (`V1__schema.sql`) and loads the demo data (`V2__seed_demo_data.sql`) on first start. To reset the database: `docker compose down -v`, then start again.

Then point the frontend at it. In the project root create `.env.local`:

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
```

and restart `npm run dev`. Delete that line to go back to mock data.

## Demo accounts (password `Demo@123`)

`customer@`, `driver@`, `owner@`, `admin@` + `truckconnect.demo`. Other seeded drivers, customers and owners use `firstname.lastname@truckconnect.demo`. Seed passwords are re-hashed with BCrypt on first startup.

## Endpoints (all under /api/v1)

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | /auth/login | public | Email or mobile + password, returns a JWT |
| POST | /auth/register | public | Customer, driver or owner sign-up |
| GET | /auth/me | signed in | Current user |
| GET | /trucks/available?pickup=&weightTons=&category= | public | Available trucks within 50 km of the pickup city, nearest first |
| POST | /fares/estimate | public | Fare breakdown for a truck and route |
| POST | /bookings | customer | Create a booking (fare computed on the server) |
| POST | /bookings/{ref}/advance-payment | customer | Record the **simulated** 20% advance and confirm the booking |
| GET | /bookings/mine | customer | My bookings |
| GET | /bookings/{ref} | customer, driver, admin | Booking detail with fare breakdown |
| GET | /admin/bookings?status=&q= | admin | All bookings, searchable |
| GET | /admin/kyc | admin | KYC review queue |
| PATCH | /admin/kyc/{id} | admin | Approve, reject or request resubmission |

Errors return `{ "message": "...", "fieldErrors": { "field": "..." } }`.

## Data model

`users` (all roles) · `trucks` (owner, driver, status, GPS position) · `bookings` (route, goods, itemised fare, status) · `payments` · `kyc_documents`. Money is stored in whole rupees. The seed's fares are computed with the same formula as `FareService`, so the numbers on screen match the database.

## Configuration

| Variable | Default |
|---|---|
| DB_URL / DB_USER / DB_PASSWORD | localhost:5432 / truckconnect / truckconnect |
| JWT_SECRET | development key. **Set your own** (base64, 32+ bytes) outside local use |
| CORS_ORIGINS | http://localhost:3000 |

## Still simulated

Payments are recorded as `SIMULATED` and no gateway is called. KYC decisions are real database updates, but no documents are uploaded or checked. Truck positions are fixed seed coordinates, with no live GPS. Distances are straight-line × 1.3 between city centres until a routing API is added.
