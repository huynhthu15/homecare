import { technicianCard } from "../accounts.js";
import { bookedTechnicianNames, durationOf, toIsoOrNull, vnDateKey } from "../booking-jobs.js";
import { get } from "./route.js";

const usable = (voucher) => voucher.active !== false && voucher.expiresAt >= vnDateKey(new Date());

/** What visitors can see without an account. */
export const publicRoutes = [
  get("/health", undefined, () => ({ ok: true, service: "homecare-backend" })),
  get("/services", undefined, ({ db, query }) => {
    const domain = query.get("domain");
    return db.services.filter((item) => item.active !== false && (!domain || item.domain === domain));
  }),
  get("/booking-options", undefined, ({ db }) => {
    const { technicians: _technicians, ...options } = db.bookingOptions;
    return { ...options, vouchers: db.vouchers.filter(usable) };
  }),
  get("/repair-options", undefined, ({ db }) => db.repairOptions),
  get("/payment-gateways", undefined, ({ db }) => db.paymentGateways),
  get("/technicians", undefined, ({ db }) => db.technicians.filter((item) => item.active !== false).map(technicianCard)),
  get("/technician-availability", undefined, ({ db, query }) => {
    const service = db.services.find((item) => item.id === query.get("serviceId"));
    const slot = { scheduledAt: toIsoOrNull(query.get("scheduledAt")), durationMinutes: service && durationOf(service) };
    return { bookedTechnicians: bookedTechnicianNames(db, slot, query.get("except") || undefined) };
  }),
  get("/reviews", undefined, ({ db, query }) => {
    const [technicianId, serviceId] = [query.get("technicianId"), query.get("serviceId")];
    return db.reviews
      .filter((item) => (!technicianId || item.technicianId === technicianId) && (!serviceId || item.serviceId === serviceId))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, Math.min(Number(query.get("limit")) || 20, 50))
      .map(({ userId: _userId, ...item }) => item);
  })
];
