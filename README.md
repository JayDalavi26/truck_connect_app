# TruckConnect

The project is organized into separate frontend and backend applications.

```text
TruckConnect/
├── frontend/   # Integrated Next.js frontend
├── backend/    # Spring Boot REST API
├── .gitignore
└── README.md
```

## Start the backend

```bash
cd backend
docker compose up -d
mvn spring-boot:run
```

## Start the frontend

In another terminal:

```bash
cd frontend
npm install
npm run dev
```

Use `frontend/.env.example` as the template for `frontend/.env.local` and set the API base URL. Keep `.env.local` and all real credentials out of version control. Backend development defaults are included in the original configuration; replace them with secure environment variables before using the project in a shared or production environment.
