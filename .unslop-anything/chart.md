# Chart

Stack: React 18, Vite, Tailwind 3
Platforms: web app, phone first
Visits: off

## Top tasks
1. Customer: see where the technician is (`/`), book a visit (`/book`), pay (`/payments`)
2. Technician: do the current job, one step at a time (`/tech`)

## Users and context
Customers at home, often on a phone. Technicians on the road, one hand, in daylight.

## Brand
- Color: trust blue `#0369a1` with orange `#f97316` for the main action, chosen by the owner
- Type: Be Vietnam Pro, drawn for Vietnamese diacritics
- Keep: the dark blue panel means "happening now" and appears nowhere else inside the app; five progress segments go with it

## Accepted
- focus-removed on `main` and the wizard step heading: focused by code only, never a Tab stop
- status-dot in notifications: marks unread, with bold type and hidden text as backup
- decorative-pulse, reduced-motion in `states.tsx`: loading skeletons, stopped by the global reduced-motion rule
- Arrow on the wizard's "Tiếp tục": it moves one step forward

## Off limits
- Routes and the order of the navigation items
