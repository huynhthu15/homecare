// Links customer bookings to technician jobs and keeps both statuses in step.
// Appointments are stored as an absolute `scheduledAt`; the service operates in Vietnam (UTC+7).
import { catalogue } from "./seed-data.js";

const MINUTE_MS = 60_000;
// Getting to the next customer takes time too.
const TRAVEL_MINUTES = 30;
const DEFAULT_MINUTES = 60;
export const MAX_AHEAD_MS = 366 * 24 * 60 * MINUTE_MS;
const LIVE_STATUSES = ["Đang di chuyển", "Đang thực hiện"];
const INACTIVE_STATUSES = ["Đã hủy", "Hoàn tất", "Hoàn thành", "Từ chối"];
export const WAITING_PAYMENT = "Chờ xác nhận thanh toán";
export const WAITING_TECHNICIAN = "Chờ kỹ thuật viên tiếp nhận";
export const CASH_DUE = "Chờ thu tiền mặt";
export const CANCELLED_PAYMENT = "Đã hủy";
const NEXT_STATUSES = {
  "Chờ nhận": ["Đã nhận", "Từ chối"],
  "Đã nhận": ["Đang di chuyển"],
  "Đang di chuyển": ["Đang thực hiện"],
  "Đang thực hiện": ["Hoàn thành"]
};

const checklistByDomain = {
  Cleaning: ["Chụp ảnh trước", "Vệ sinh theo gói dịch vụ", "Dọn khu vực làm việc", "Chụp ảnh sau"],
  Repair: ["Chẩn đoán lỗi", "Báo giá linh kiện", "Sửa chữa và chạy thử", "Khách nghiệm thu"],
  Appliance: ["Kiểm tra tổng quát", "Vệ sinh và bảo trì", "Chạy thử thiết bị", "Khuyến nghị sử dụng"]
};
export const createChecklist = (domain) => checklistByDomain[domain] || checklistByDomain.Appliance;

export function createId(prefix) {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${timestamp}${random}`;
}

export const isActiveStatus = (status) => !INACTIVE_STATUSES.includes(status);
export const isUnderWay = (status) => LIVE_STATUSES.includes(status);

/** Stops a stale screen from moving a job backwards or reopening a finished one. */
export const canMoveTo = (job, status) => (NEXT_STATUSES[job.status] || []).includes(status);
export const canShareLocation = (job) => isUnderWay(job?.status);

export function toIsoOrNull(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export const vnDateKey = (date) => new Date(date.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

/** Minutes in a duration such as "90 phút". */
export const durationOf = (service) => Number.parseInt(service?.duration, 10) || DEFAULT_MINUTES;

function sameSlot(item, slot) {
  if (!slot.scheduledAt || !item.scheduledAt) return false;
  const [start, other] = [Date.parse(slot.scheduledAt), Date.parse(item.scheduledAt)];
  const length = (value) => ((value.durationMinutes || DEFAULT_MINUTES) + TRAVEL_MINUTES) * MINUTE_MS;
  return start < other + length(item) && other < start + length(slot);
}

/** Technicians who cannot come at that time: at another visit, on a day off or not taking work. */
export function bookedTechnicianNames(db, slot, exceptBookingId) {
  const visits = [...db.bookings, ...db.technicianJobs.filter((job) => !job.bookingId)];
  const day = slot.scheduledAt && vnDateKey(new Date(slot.scheduledAt));
  return db.technicians
    .filter((technician) =>
      technician.active === false ||
      (technician.daysOff || []).includes(day) ||
      visits.some((item) =>
        (item.technician === technician.name || item.technicianId === technician.id) &&
        item.id !== exceptBookingId && isActiveStatus(item.status) && sameSlot(item, slot)))
    .map((item) => item.name);
}

/** Name and phone as the customer has them now, not as they were when the job was created. */
export function contactOf(db, booking, job) {
  const profile = db.profiles.find((item) => item.id === booking?.userId);
  return { customer: profile?.name || job.customer, phone: profile?.phone || job.phone };
}

/** The job a booking is being handled by; jobs handed to someone else are kept as history. */
export const currentJob = (db, bookingId) =>
  db.technicianJobs.filter((job) => job.bookingId === bookingId && !job.replaced).at(-1) || null;

export function createJob(db, booking) {
  const technician = db.technicians.find((item) => item.name === booking.technician);
  if (!technician) return null;

  const profile = db.profiles.find((item) => item.id === booking.userId);
  const earlier = db.technicianJobs.filter((job) => job.bookingId === booking.id).length;
  const now = new Date().toISOString();
  const job = {
    id: `HC-${booking.id.replace(/^BK-/, "")}${earlier ? `-${earlier + 1}` : ""}`,
    bookingId: booking.id,
    technicianId: technician.id,
    service: booking.service,
    customer: profile?.name || "Khách hàng",
    phone: profile?.phone || "",
    address: booking.address,
    time: booking.time,
    scheduledAt: booking.scheduledAt,
    durationMinutes: booking.durationMinutes,
    status: "Chờ nhận",
    fee: booking.amount,
    cashDue: booking.cashDue,
    priority: booking.priority || "Tiêu chuẩn",
    note: booking.note,
    deviceName: booking.deviceName,
    warranty: booking.source === "warranty" || undefined,
    extras: catalogue.bookingOptions.addOns.filter((item) => (booking.addOns || []).includes(item.id)).map((item) => item.label),
    checklist: createChecklist(booking.domain),
    history: [{ status: "Chờ nhận", at: now }],
    createdAt: now
  };
  booking.technicianId = technician.id;
  db.technicianJobs.push(job);
  return job;
}

/** Maintenance, warranty and free visits go to the technician at once; the others wait for payment. */
export const goesStraightToWork = (booking) => ["reminder", "warranty"].includes(booking.source) || booking.amount === 0;

/** Creates the technician's job once. */
export const ensureJobForBooking = (db, booking) => currentJob(db, booking.id) || createJob(db, booking);

/** Cash is collected when the visit ends. After a refusal the customer still means to pay cash, just not this technician. */
function settleCash(db, job, booking, status, at) {
  if (status === "Từ chối") delete job.cashDue;
  if (!booking?.cashDue || status !== "Hoàn thành") return;

  const payment = db.payments.find((item) => item.id === booking.paymentId);
  if (payment) Object.assign(payment, { status: "Thành công", collectedAt: at });
  delete booking.cashDue;
  delete job.cashDue;
}

/** The device shows when it was last looked after; a repair clears its fault, routine care does not. */
function recordService(db, booking, at) {
  const device = db.devices.find((item) => item.id === booking.deviceId && item.userId === booking.userId);
  if (!device) return;
  device.lastService = vnDateKey(new Date(at)).split("-").reverse().join("/");
  if (booking.domain === "Repair" || device.health >= 60) Object.assign(device, { health: Math.max(device.health, 92), status: "Hoạt động tốt" });
  db.alerts = db.alerts.filter((item) => item.deviceId !== device.id);
}

const WARRANTY_DAYS = catalogue.repairOptions.warrantyDurationDays;
const hasWarranty = (booking) => booking.domain === "Repair" || (booking.addOns || []).includes("warranty");

export function applyJobStatus(db, job, status, technician, at = new Date().toISOString()) {
  job.status = status;
  job.updatedAt = at;
  job.history = [...(job.history || []), { status, at }];

  const booking = db.bookings.find((item) => item.id === job.bookingId);
  if (booking) {
    booking.status = status;
    booking.technician = technician.name;
  }
  settleCash(db, job, booking, status, at);

  if (status === "Hoàn thành") {
    job.completedAt = at;
    technician.completedJobs = (technician.completedJobs || 0) + 1;
    if (booking) {
      booking.completedAt = at;
      recordService(db, booking, at);
      if (hasWarranty(booking) && booking.source !== "warranty") {
        booking.warrantyUntil = new Date(Date.parse(at) + WARRANTY_DAYS * 24 * 60 * MINUTE_MS).toISOString();
      }
    }
  }

  const reminder = job.bookingId && db.reminders.find((item) => item.bookingId === job.bookingId);
  if (reminder && status === "Từ chối") reopenReminder(reminder);
  if (reminder && status === "Hoàn thành") completeReminder(db, reminder, at);
}

/** The maintenance still has to happen, so it can be booked again. */
export function reopenReminder(reminder) {
  reminder.status = "pending";
  delete reminder.bookingId;
}

/** Repeating work comes back after its interval, counted from the day it was really done. */
export function completeReminder(db, reminder, at = new Date().toISOString()) {
  if (reminder.status === "done") return;
  Object.assign(reminder, { status: "done", completedAt: at, updatedAt: at });
  if (!(reminder.repeatMonths > 0)) return;

  const [year, month, day] = vnDateKey(new Date(at)).split("-").map(Number);
  const lastDay = new Date(Date.UTC(year, month - 1 + reminder.repeatMonths + 1, 0)).getUTCDate();
  const next = new Date(Date.UTC(year, month - 1 + reminder.repeatMonths, Math.min(day, lastDay)));
  const { id: _id, bookingId: _booking, completedAt: _done, ...rest } = reminder;
  db.reminders.push({ ...rest, id: createId("RM"), dueDate: next.toISOString().slice(0, 10), status: "pending", createdAt: at, updatedAt: at });
}

/** Records payment on the booking without hiding the progress of a job already under way. */
export function markBookingPaid(db, booking, payment) {
  const job = currentJob(db, booking.id);
  booking.paymentId = payment.id;
  booking.paidAt = payment.createdAt;
  // After the visit there is nothing left to wait for, so cash counts as collected.
  if (payment.status === CASH_DUE && isActiveStatus(booking.status)) {
    booking.cashDue = payment.amount;
    if (job) job.cashDue = payment.amount;
  } else {
    payment.status = "Thành công";
  }
  if (!job && isActiveStatus(booking.status)) {
    booking.status = booking.cashDue ? WAITING_TECHNICIAN : "Đã thanh toán";
    ensureJobForBooking(db, booking);
  }
}
