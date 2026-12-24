import { refund } from "./booking-changes.js";
import { createChecklist, durationOf } from "./booking-jobs.js";
import { catalogue } from "./seed-data.js";
import { customers, technicians } from "./sample-people.js";
import { samplePhoto } from "./sample-photo.js";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const VN_OFFSET = 7 * 60 * MINUTE;

const dayKey = (time) => new Date(time + VN_OFFSET).toISOString().slice(0, 10);
/** `days` from today at a Vietnamese clock time. */
export const at = (now, days, clock) => Date.parse(`${dayKey(now.getTime() + days * DAY)}T${clock}:00+07:00`);
const iso = (time) => new Date(time).toISOString();

const { bookingOptions, repairOptions, paymentGateways } = catalogue;

/** Charged the way the booking wizard charges. */
function priceOf(service, addOns = [], urgencyFee = 0) {
  if (service.domain === "Repair") {
    return Math.round((service.price + repairOptions.diagnosticFee + urgencyFee) * (1 + repairOptions.warrantyRate));
  }
  const fee = service.domain === "Cleaning" ? bookingOptions.cleaningPlatformFee : bookingOptions.bookingPlatformFee;
  return service.price + fee + bookingOptions.addOns.filter((item) => addOns.includes(item.id)).reduce((sum, item) => sum + item.price, 0);
}

/**
 * Adds one visit with everything that belongs to it: booking, payment, job, report.
 * `reached` is the furthest job status; times before it are filled in backwards from the appointment.
 */
export function addVisit(db, spec) {
  const service = catalogue.services.find((item) => item.id === spec.service);
  const customer = customers[spec.customer - 1];
  const technician = technicians.find((item) => item.id === spec.technician);
  const gateway = paymentGateways.find((item) => item.id === spec.gateway);
  const { number, scheduled, addOns = [] } = spec;
  const created = spec.created ?? scheduled - DAY;
  const amount = priceOf(service, addOns);
  const booking = {
    id: `BK-${number}`, userId: customer.id, service: service.title, serviceId: service.id, domain: service.domain,
    time: dayKey(scheduled).split("-").reverse().join("/"), scheduledAt: iso(scheduled), status: "Chờ xác nhận thanh toán",
    technician: technician.name, technicianId: technician.id, amount, address: customer.address, note: spec.note ?? "",
    voucher: "", addOns, source: "booking", durationMinutes: durationOf(service), createdAt: iso(created)
  };
  db.bookings.push(booking);
  if (!gateway) return booking;

  const paid = {
    id: `TXN-${number}`, userId: customer.id, bookingId: booking.id, service: service.title, method: gateway.name, gateway: gateway.name,
    gatewayRef: `${gateway.referencePrefix}-${number}`, createdAt: iso(created + 3 * MINUTE),
    amount: amount + gateway.fee + Math.round(amount * bookingOptions.paymentProtectionRate), status: "Thành công"
  };
  db.payments.push(paid);
  Object.assign(booking, { paymentId: paid.id, paidAt: paid.createdAt });

  const reached = spec.cancelled ? "Đã hủy" : spec.reached ?? "Chờ nhận";
  const cashDue = gateway.cash && !["Hoàn thành", "Đã hủy"].includes(reached) ? paid.amount : undefined;
  if (cashDue) Object.assign(booking, { cashDue });
  if (cashDue) paid.status = "Chờ thu tiền mặt";

  const minutes = durationOf(service);
  const steps = [
    ["Chờ nhận", created + 3 * MINUTE], ["Đã nhận", created + 40 * MINUTE], ["Đang di chuyển", scheduled - 25 * MINUTE],
    ["Đang thực hiện", scheduled + 4 * MINUTE], ["Hoàn thành", scheduled + (minutes + 6) * MINUTE]
  ];
  const last = steps.findIndex(([status]) => status === reached);
  const stopped = last === -1;
  const history = stopped ? [steps[0], [reached, created + 90 * MINUTE]] : steps.slice(0, last + 1);
  const job = {
    id: `HC-${number}`, bookingId: booking.id, technicianId: technician.id, service: service.title, customer: customer.name,
    phone: customer.phone, address: customer.address, time: booking.time, scheduledAt: booking.scheduledAt, status: reached, fee: amount,
    cashDue, priority: "Tiêu chuẩn", note: booking.note, checklist: createChecklist(service.domain), durationMinutes: minutes,
    extras: bookingOptions.addOns.filter((item) => addOns.includes(item.id)).map((item) => item.label),
    history: history.map(([status, time]) => ({ status, at: iso(Math.min(time, spec.latest ?? time)) })), createdAt: paid.createdAt
  };
  db.technicianJobs.push(job);
  booking.status = reached === "Chờ nhận" ? (cashDue ? "Chờ kỹ thuật viên tiếp nhận" : "Đã thanh toán") : reached;

  if (spec.cancelled) {
    const cancelledAt = job.history.at(-1).at;
    Object.assign(booking, { cancelReason: spec.cancelled, cancelledBy: "customer", cancelledAt });
    refund(booking, paid, cancelledAt);
  }

  if (reached === "Hoàn thành") {
    const completedAt = job.history.at(-1).at;
    Object.assign(job, { completedAt });
    if (gateway.cash) paid.collectedAt = completedAt;
    Object.assign(booking, { completedAt });
    if (service.domain === "Repair" || addOns.includes("warranty")) {
      booking.warrantyUntil = iso(Date.parse(completedAt) + repairOptions.warrantyDurationDays * DAY);
    }
    if (spec.report) {
      job.reportId = `RPT-${number}`;
      db.technicianReports.push({
        id: job.reportId, technicianId: technician.id, jobId: job.id, beforePhoto: samplePhoto(spec.photo, false), afterPhoto: samplePhoto(spec.photo, true),
        note: spec.report, completedAt
      });
    }
    if (spec.review) {
      const [rating, comment, tags = []] = spec.review;
      const review = {
        id: `RV-${number}`, bookingId: booking.id, userId: customer.id, customerName: customer.name, technicianId: technician.id,
        technicianName: technician.name, serviceId: service.id, service: service.title, rating, comment, tags,
        createdAt: iso(Date.parse(completedAt) + 3 * 60 * MINUTE)
      };
      db.reviews.push(review);
      booking.reviewId = review.id;
    }
  }
  return booking;
}
