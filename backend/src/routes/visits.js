import { cancelBooking, moveBooking, requestWarranty } from "../booking-changes.js";
import {
  MAX_AHEAD_MS, WAITING_PAYMENT, WAITING_TECHNICIAN, bookedTechnicianNames, createId, currentJob, durationOf, ensureJobForBooking, goesStraightToWork, isUnderWay, toIsoOrNull, vnDateKey
} from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, put, text } from "./route.js";

const customer = "customer";
const bookingOf = (db, user, id) =>
  db.bookings.find((item) => item.id === id && item.userId === user.id) || refuse(404, "Không tìm thấy lịch hẹn");

/** Everything known about a visit: who comes, how far along they are, where they are and what they reported. */
export function trackingFor(db, booking) {
  const job = currentJob(db, booking.id);
  const technician = db.technicians.find((item) => item.id === job?.technicianId);
  const location = isUnderWay(job?.status)
    ? db.technicianLocations.filter((item) => item.jobId === job.id && item.technicianId === job.technicianId).at(-1)
    : null;
  const report = job?.reportId ? db.technicianReports.find((item) => item.id === job.reportId) : null;
  const review = booking.reviewId ? db.reviews.find((item) => item.id === booking.reviewId) : null;

  return {
    booking,
    job: job && { id: job.id, status: job.status, history: job.history || [] },
    technician: technician
      ? { id: technician.id, name: technician.name, role: technician.role, phone: technician.phone, rating: technician.rating }
      : null,
    location: location ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy, createdAt: location.createdAt } : null,
    report: report ? { beforePhoto: report.beforePhoto, afterPhoto: report.afterPhoto, note: report.note } : null,
    review: review ? { rating: review.rating, comment: review.comment, tags: review.tags, createdAt: review.createdAt } : null
  };
}

function checkVoucher(db, code, domain) {
  if (!code) return;
  const voucher = db.vouchers.find((item) => item.code === code);
  if (!voucher || voucher.active === false || voucher.expiresAt < vnDateKey(new Date()) || (voucher.domain && voucher.domain !== domain)) {
    refuse(400, "Mã ưu đãi này không còn dùng được cho dịch vụ bạn chọn.");
  }
}

/** The new score counts as one more among all the ratings given before. */
function addRating(item, rating) {
  if (!item) return;
  const count = item.ratingCount || 0;
  // Kept exact: rounding here would swallow the small effect of one review among many.
  item.rating = ((item.rating || 0) * count + rating) / (count + 1);
  item.ratingCount = count + 1;
}

export const visitRoutes = [
  get("/bookings", customer, ({ db, user }) => db.bookings.filter((item) => item.userId === user.id)),
  get("/bookings/:id/tracking", customer, ({ db, user, params }) => trackingFor(db, bookingOf(db, user, params.id))),

  post("/bookings", customer, ({ db, user, body }) => {
    const service = db.services.find((item) => item.id === body.serviceId);
    if (service?.active === false) refuse(400, "Dịch vụ này đang tạm ngừng. Vui lòng chọn dịch vụ khác.");
    const source = body.source === "reminder" ? "reminder" : "booking";
    const booking = {
      id: createId("BK"), userId: user.id, service: text(body.service), serviceId: service?.id, domain: text(body.domain) || "Appliance",
      time: text(body.time), scheduledAt: toIsoOrNull(body.scheduledAt), durationMinutes: service && durationOf(service),
      priority: text(body.priority) || undefined, status: WAITING_PAYMENT,
      technician: text(body.technician), amount: Number(body.amount || 0), address: text(body.address), note: text(body.note),
      voucher: text(body.voucher).toUpperCase(), addOns: Array.isArray(body.addOns) ? body.addOns : [], source,
      reminderId: text(body.reminderId) || undefined, deviceId: text(body.deviceId) || undefined, deviceName: text(body.deviceName) || undefined,
      createdAt: new Date().toISOString()
    };

    if (!booking.service || !booking.scheduledAt || !booking.address) refuse(400, "Dịch vụ, thời gian và địa chỉ là bắt buộc");
    if (!Number.isFinite(booking.amount) || booking.amount < 0) refuse(400, "Chi phí không hợp lệ");
    if (Date.parse(booking.scheduledAt) <= Date.now()) refuse(400, "Khung giờ này đã qua. Vui lòng chọn giờ khác.");
    if (Date.parse(booking.scheduledAt) > Date.now() + MAX_AHEAD_MS) refuse(400, "Chỉ đặt được lịch trong vòng một năm tới.");
    checkVoucher(db, booking.voucher, booking.domain);
    const technician = db.technicians.find((item) => item.name === booking.technician);
    if (!technician) refuse(400, "Hãy chọn kỹ thuật viên");
    if (bookedTechnicianNames(db, booking).includes(technician.name)) {
      refuse(409, `${technician.name} đã có lịch trong khung giờ này. Vui lòng chọn kỹ thuật viên hoặc giờ khác.`);
    }
    booking.technicianId = technician.id;

    const reminder = booking.reminderId && db.reminders.find((item) => item.id === booking.reminderId && item.userId === user.id);
    if (reminder && reminder.status !== "pending") refuse(409, "Nhắc việc này đã được đặt lịch hoặc đã làm xong.");
    if (reminder) Object.assign(reminder, { status: "scheduled", bookingId: booking.id, updatedAt: booking.createdAt });

    db.bookings.push(booking);
    if (goesStraightToWork(booking)) {
      booking.status = WAITING_TECHNICIAN;
      ensureJobForBooking(db, booking);
    }
    return created(booking);
  }),

  post("/bookings/:id/cancel", customer, ({ db, user, params, body }) =>
    cancelBooking(db, bookingOf(db, user, params.id), { reason: text(body.reason) || "Không nêu lý do", by: "customer" })),
  put("/bookings/:id/schedule", customer, ({ db, user, params, body }) => moveBooking(db, bookingOf(db, user, params.id), body)),
  post("/bookings/:id/warranty", customer, ({ db, user, params, body }) => created(requestWarranty(db, bookingOf(db, user, params.id), body))),

  post("/bookings/:id/review", customer, ({ db, user, params, body }) => {
    const booking = bookingOf(db, user, params.id);
    const rating = Number(body.rating);
    if (booking.status !== "Hoàn thành") refuse(409, "Chỉ đánh giá được khi công việc đã hoàn thành.");
    if (booking.reviewId) refuse(409, "Bạn đã đánh giá lịch hẹn này.");
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) refuse(400, "Hãy chọn từ 1 đến 5 sao.");

    const technician = db.technicians.find((item) => item.id === currentJob(db, booking.id)?.technicianId || item.name === booking.technician);
    const review = {
      id: createId("RV"), bookingId: booking.id, userId: user.id, customerName: user.name, technicianId: technician?.id, technicianName: technician?.name,
      serviceId: booking.serviceId, service: booking.service, rating, comment: text(body.comment).slice(0, 500),
      tags: (Array.isArray(body.tags) ? body.tags : []).map(String).slice(0, 6), createdAt: new Date().toISOString()
    };
    db.reviews.push(review);
    booking.reviewId = review.id;
    addRating(technician, rating);
    addRating(db.services.find((item) => item.id === booking.serviceId), rating);
    return created(review);
  })
];
