# TruckConnect

Connecting Goods. Empowering Transport. A logistics marketplace for customers, drivers, truck owners and admins.

- **Frontend** (this folder): Next.js app. Runs on mock data by default.
- **Backend** (`backend/`): Spring Boot API with PostgreSQL. See `backend/README.md`. Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` to use it.

Payments, KYC document checks, GPS and settlements are simulated and labelled as such.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck  # strict TypeScript check
npm run build      # production build
```

Requires Node 18.18+ (Node 20 recommended). Inter is loaded via `next/font/google`, and sample photos come from images.unsplash.com, so the first run needs internet access. Replace the photo URLs in `src/mock-data/index.ts` with your own licensed images in `public/` before launch.

## Demo logins (password for all: `Demo@123`)

| Role | Email | Lands on |
|---|---|---|
| Customer | customer@truckconnect.demo | /customer/dashboard |
| Driver | driver@truckconnect.demo | /driver/dashboard |
| Truck owner | owner@truckconnect.demo | /owner/dashboard |
| Admin | admin@truckconnect.demo | /admin/dashboard |

The login page has one-click buttons that fill these in. Dashboards are not route-protected in this prototype.

## Stack

Next.js 15 (App Router) · React 19 · TypeScript (strict) · Tailwind CSS 4 · Lucide React · Recharts · Framer Motion · React Hook Form · Zod

## Structure

```
src/
  app/                    routes (landing, login, register, customer/*, driver/*, owner/*, admin/*)
    <role>/layout.tsx     shared DashboardShell with role sidebar
    <role>/[section]/     phase-2 placeholder for sidebar sections not built yet
  components/
    ui/                   Button, Card, Badge, Field, Modal
    common/               Toast, KPI card, charts, logo, empty state, auth layout
    layout/               DashboardShell (sidebar, mobile drawer, demo banner)
    landing/              Navbar, Hero (with search), page sections
    customer/ driver/ admin/
  features/
    authentication/       Zod schemas, register form
    booking/              booking schemas, fare breakdown view
  constants/              cities, truck categories, demo users, navigation
  mock-data/              every sample record (kept out of components)
  lib/                    fare calculator, INR formatting, localStorage helpers
  services/api.ts         API seam for Spring Boot (mock today)
  types/                  shared domain types
```

## Checklist

**Done (phase 1)**
- [x] Design system: palette, Inter, tokens in `globals.css`, reusable UI primitives
- [x] Landing page: responsive navbar, hero with validated truck search, trust indicators, how it works, features, truck categories, CTA, footer
- [x] Login (validation, demo accounts, remember me, forgot-password notice) and role-based registration (customer / driver / owner)
- [x] Customer: dashboard with KPIs, bookings, payments, spending chart; Book a Truck form (RHF + Zod); available trucks with filters, sorting, loading/empty/error states, details modal; fare breakdown with 20% / 80% split; booking confirmation with simulated advance payment; live tracking with animated SVG route map
- [x] Driver: online/offline toggle (persisted), accept/reject requests, active trip with step-by-step status actions, earnings chart, KYC document statuses
- [x] Owner: fleet KPIs, truck cards, add/edit truck with validation, assign and remove drivers
- [x] Admin: 8 KPIs, bookings / revenue / registrations / utilization charts, searchable and filterable booking table, KYC queue with review modal (approve / reject / request resubmission, persisted)
- [x] Toasts, modals, localStorage for search, selected truck, booking, driver availability and KYC decisions

**Pending (phase 2, frontend)**
- [ ] Customer: payments, ratings, profile pages
- [ ] Driver: dedicated earnings/settlement history, my trucks, ratings, profile
- [ ] Owner: manage drivers, bookings, earnings, settlements, documents
- [ ] Admin: customers, drivers, owners, fleet table, live fleet map with side panel, payments, settlements, complaints, analytics, settings
- [ ] Route guards based on session role

## Phase 2 backend status

**Connected to the database:** login and registration (JWT), truck search, fare calculation, booking creation, simulated advance payment, admin KYC review, route guards on the dashboards.

**Still on mock data in the UI:** the customer, driver, owner and admin overview numbers and charts, owner fleet management, driver requests and trips. The endpoints for these are the next backend increment.

## Needs the Spring Boot backend (remaining)

Authentication (JWT, OTP, password reset) · real booking creation and status lifecycle · pricing service with routed distances and tolls · payment gateway for advance/final payments, refunds and payouts · KYC document upload, storage and verification · GPS ingestion and map provider (Google Maps / Mapbox) · settlements and commission ledger · ratings, complaints and disputes · notifications (SMS / push).

Point `NEXT_PUBLIC_API_BASE_URL` (see `.env.example`) at the API and replace the bodies in `src/services/api.ts` with `request()` calls.
