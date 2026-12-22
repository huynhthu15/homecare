# HomeCare Super App

A frontend showcase: one React app where customers book home services and follow the technician, and technicians work through their jobs from a phone.

![A customer follows the visit while the technician works through it](docs/images/visit.gif)

[Watch the full demo (2 min)](docs/homecare-demo.mp4)

| Home | Home, dark theme |
| --- | --- |
| ![Home page with the next thing to do, device health and spending](docs/images/home.png) | ![The same page in the dark theme](docs/images/home-dark.png) |

![Following a visit, with the technician on a map](docs/images/tracking.png)

![Four phone screens: home, booking wizard, photo report and technician job](docs/images/phones.png)

## Try it

```bash
npm install
npm run demo      # http://127.0.0.1:3020
```

No server and no account needed: pick a role on the login page, and switch roles from the bar at the top to see both sides of the same visit. The demo runs the API code inside the browser and keeps its sample data there. The data starts fresh after a day, or when you press "Làm mới dữ liệu".

### Put the demo online

`npm run build:demo` writes a static site to `dist/`. `vercel.json` holds the settings for Vercel, so `npx vercel` from this folder is enough. On any other static host, send unknown paths to `index.html`. Serve it over HTTPS, which the browser features behind the demo require.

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

## Run with the API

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
  demo/         In-browser API and sample data for the demo build
  features/     auth, home, booking-wizard, bookings, devices, payments, profile, technician
backend/
  src/          Endpoints (api.js), HTTP server, JSON store, booking and job rules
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

This is a demo:

- Session tokens are not signed, so they can be forged.
- Technician passwords are stored in plain text.
- Payment is simulated; no money moves.
- There is no arrival estimate, because customer addresses have no coordinates.
