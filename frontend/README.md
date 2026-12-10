# Mali svijet — vrtićki dnevnik

React/Vite frontend for the existing Express API. The API remains the source of truth; dashboard totals and record lists are loaded from authenticated API responses.

## Run locally

1. Start the backend and connect it to MongoDB as described in the backend README.
2. Copy `.env.example` to `.env.local` and set `VITE_API_BASE_URL` to the backend API URL (default: `http://localhost:3000/api`).
3. Install dependencies and start the frontend:

   ```sh
   npm install
   npm run dev
   ```

The backend permits cross-origin `/api` requests. No frontend-only demo records or API mocks are included.

## Supported roles and features

- **Administrator:** children, groups, educators, guardians, enrollment review, and child activity records.
- **Educator:** assigned group and children, group overview, and create/update child activity records.
- **Parent / guardian:** own approved children and activity journals, submit enrollment requests, and track request status.
- **Authentication:** administrator, educator, and guardian login; parent registration; protected pages use the backend-issued bearer token.

The UI only exposes operations available in the backend. In particular, schedules and standalone activity calendars are not shown because the API does not provide those endpoints.
