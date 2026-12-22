# HomeCare Super App

HomeCare is a home-services web app. Customers book cleaning and repairs, follow the technician, look after their devices and pay. Technicians work through their jobs from a phone. One React app serves both roles; a small Node.js API stores the data.

## Features

**Customers**

- Dashboard with the next thing to do, spending by month and maintenance reminders.
- Four-step booking wizard with a running price and a draft that survives a reload.
- Booking page with a progress timeline and the technician's last shared location, refreshed every 10 seconds.
- Devices with health, room filter and reminders.
- Checkout, payment history and printable receipts.
- Quick search with Ctrl+K, which also matches Vietnamese typed without accents.
- Light and dark themes, on phone and desktop layouts.

**Technicians**

- Today's jobs, with one button for the next step.
- Directions, calls to the customer and location sharing.
- Checklist and photo report to complete a job.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run

```bash
npm install
npm run dev:api   # API on http://localhost:4000
npm run dev       # in a second terminal: app on http://127.0.0.1:3020
```

The backend has no dependencies of its own to install.

| Variable | Used by | Default |
| --- | --- | --- |
| `VITE_API_URL` | Frontend | `http://localhost:4000` |
| `PORT` | Backend | `4000` |
| `DB_PATH` | Backend | `backend/data/db.json` |

The API writes to `backend/data/db.json`, which is tracked in git. Point `DB_PATH` at another file to keep your working tree clean.

## Sample accounts

| Role | Account | Password |
| --- | --- | --- |
| Customer | `khang.nguyen@example.com` | `123456` |
| Customer | `linh.tran@example.com` | `123456` |
| Technician | `TECH-088` | `123456` |

`TECH-088` is the only technician who can sign in, so only bookings assigned to them move through every step.

## Structure

```text
src/
  app/          Router, role guards, layouts, quick search, notifications
  lib/          API client, session, scheduling, status and pricing rules
  components/   Shared interface components
  features/     auth, home, booking-wizard, bookings, devices, payments, profile, technician
backend/
  src/          API server, JSON store, booking and job rules
  test/         API tests
e2e/            Playwright tests
```

## Checks

```bash
npm run typecheck
npm run lint
npm test            # unit tests
npm run test:api    # API tests
npm run test:e2e    # browser tests; run `npx playwright install chromium` once first
npm run build
```

API and browser tests use a temporary database.

## Known limits

This is a demo. Before real use:

- Session tokens are not signed, so they can be forged.
- `/bookings`, `/payments` and `/devices` return every user's records to anonymous callers.
- Technician passwords are stored in plain text.
- Payment is simulated; no money moves.
- There is no arrival estimate, because customer addresses have no coordinates.
