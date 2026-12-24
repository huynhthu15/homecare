// What can happen to a visit besides going ahead: cancelling, moving, changing technician, warranty.
import {
  CANCELLED_PAYMENT, CASH_DUE, MAX_AHEAD_MS, WAITING_PAYMENT, WAITING_TECHNICIAN, bookedTechnicianNames, createId, createJob, currentJob, goesStraightToWork,
  isActiveStatus, isUnderWay, reopenReminder, toIsoOrNull
} from "./booking-jobs.js";
import { refuse } from "./refusal.js";

/** Money paid online goes back; cash that was never handed over is simply not owed any more. */
export function refund(booking, payment, at) {
  if (payment?.status === CASH_DUE || payment?.gateway === "Tiền mặt") {
    payment.status = CANCELLED_PAYMENT;
    delete booking.paymentId;
    delete booking.paidAt;
  } else if (payment) {
    Object.assign(payment, { status: "Đã hoàn tiền", refundedAt: at });
    booking.refundedAmount = payment.amount;
  }
  delete booking.cashDue;
}

function assertChangeable(booking) {
  if (isUnderWay(booking.status)) refuse(409, "Kỹ thuật viên đã lên đường nên không thay đổi được lịch này. Hãy gọi hoặc nhắn cho kỹ thuật viên.");
  if (!isActiveStatus(booking.status) && booking.status !== "Từ chối") refuse(409, "Lịch hẹn này đã kết thúc.");
}

function endJob(job, at) {
  if (!job || !isActiveStatus(job.status)) return;
  Object.assign(job, { status: "Đã hủy", updatedAt: at, history: [...(job.history || []), { status: "Đã hủy", at }] });
  delete job.cashDue;
}

export function cancelBooking(db, booking, { reason, by }) {
  assertChangeable(booking);
  const at = new Date().toISOString();
  endJob(currentJob(db, booking.id), at);
  refund(booking, db.payments.find((item) => item.id === booking.paymentId), at);
  Object.assign(booking, { status: "Đã hủy", cancelReason: reason, cancelledBy: by, cancelledAt: at });

  const reminder = db.reminders.find((item) => item.bookingId === booking.id && item.status !== "done");
  if (reminder) reopenReminder(reminder);
  return booking;
}

const slotFrom = (body, booking) => {
  const scheduledAt = toIsoOrNull(body.scheduledAt);
  if (!scheduledAt) refuse(400, "Hãy chọn ngày và giờ hẹn.");
  if (Date.parse(scheduledAt) <= Date.now()) refuse(400, "Khung giờ này đã qua. Vui lòng chọn giờ khác.");
  if (Date.parse(scheduledAt) > Date.now() + MAX_AHEAD_MS) refuse(400, "Chỉ đặt được lịch trong vòng một năm tới.");
  return { scheduledAt, time: String(body.time || "").trim() || booking.time };
};

function technicianFor(db, booking, name, slot) {
  const technician = db.technicians.find((item) => item.name === name);
  if (!technician || !(technician.domains || []).includes(booking.domain)) refuse(400, "Kỹ thuật viên này không nhận loại dịch vụ của bạn.");
  if (bookedTechnicianNames(db, { ...booking, ...slot }, booking.id).includes(technician.name)) {
    refuse(409, `${technician.name} không nhận được khung giờ này. Vui lòng chọn kỹ thuật viên hoặc giờ khác.`);
  }
  return technician;
}

/** Moves a visit to another time, another technician or both. The payment stays with the booking. */
export function moveBooking(db, booking, body) {
  assertChangeable(booking);
  const linked = booking.reminderId && db.reminders.find((item) => item.id === booking.reminderId);
  if (linked?.status === "scheduled" && linked.bookingId !== booking.id) refuse(409, "Việc bảo trì này đã được đặt bằng một lịch khác. Bạn hãy hủy lịch này.");
  const slot = slotFrom(body, booking);
  const technician = technicianFor(db, booking, String(body.technician || booking.technician), slot);
  const job = currentJob(db, booking.id);
  const at = new Date().toISOString();
  if (job?.status === "Từ chối" && job.technicianId === technician.id && job.scheduledAt === slot.scheduledAt) {
    refuse(409, `${technician.name} đã từ chối khung giờ này. Vui lòng chọn người khác hoặc đổi giờ.`);
  }
  const sameTechnician = job?.technicianId === technician.id && isActiveStatus(job.status);

  // Urgency was for the time first promised.
  const newTime = Date.parse(slot.scheduledAt) !== Date.parse(booking.scheduledAt);
  if (newTime) delete booking.priority;
  Object.assign(booking, slot, { technician: technician.name, technicianId: technician.id, movedAt: at });
  if (job && !sameTechnician) {
    endJob(job, at);
    job.replaced = true;
  }
  const goesAhead = Boolean(booking.paymentId) || goesStraightToWork(booking);
  if (sameTechnician) {
    // The new time needs the technician's agreement again.
    Object.assign(job, slot, { status: "Chờ nhận", updatedAt: at, history: [...(job.history || []), { status: "Chờ nhận", at }] });
  } else if (goesAhead) {
    createJob(db, booking);
  }
  if (sameTechnician && newTime) job.priority = "Tiêu chuẩn";
  booking.status = !goesAhead ? WAITING_PAYMENT : booking.paymentId && !booking.cashDue ? "Đã thanh toán" : WAITING_TECHNICIAN;

  if (linked?.status === "pending") Object.assign(linked, { status: "scheduled", bookingId: booking.id, updatedAt: at });
  return booking;
}

/** A free return visit while the warranty lasts, one at a time. */
export function requestWarranty(db, booking, body) {
  if (!booking.warrantyUntil) refuse(409, "Lịch hẹn này không có bảo hành.");
  if (Date.parse(booking.warrantyUntil) < Date.now()) refuse(409, "Thời hạn bảo hành đã hết.");
  if (db.bookings.some((item) => item.parentId === booking.id && (isActiveStatus(item.status) || item.status === "Từ chối"))) refuse(409, "Bạn đã có một lịch bảo hành đang chờ xử lý.");
  const note = String(body.note || "").trim();
  if (!note) refuse(400, "Hãy mô tả vấn đề để kỹ thuật viên chuẩn bị.");

  const slot = slotFrom(body, booking);
  const { id, userId, service, serviceId, domain, address, durationMinutes, deviceId, deviceName } = booking;
  const visit = {
    id: createId("BK"), parentId: id, userId, service, serviceId, domain, address, durationMinutes, deviceId, deviceName, ...slot,
    status: WAITING_TECHNICIAN, amount: 0, note, addOns: [], voucher: "", source: "warranty", createdAt: new Date().toISOString()
  };
  visit.technician = technicianFor(db, visit, String(body.technician || booking.technician), slot).name;
  db.bookings.push(visit);
  createJob(db, visit);
  return visit;
}
