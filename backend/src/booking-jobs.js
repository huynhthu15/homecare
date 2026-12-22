// Links customer bookings to technician jobs and keeps both statuses in step.
// Appointments are stored as an absolute `scheduledAt`; the service operates in Vietnam (UTC+7).

const VN_OFFSET = "+07:00";
const DAY_MS = 86_400_000;
// The longest service in the catalogue takes 90 minutes.
const VISIT_MS = 90 * 60_000;
const LIVE_LOCATION_STATUSES = ["Đang di chuyển", "Đang thực hiện"];
export const CASH_DUE = "Chờ thu tiền mặt";
const CANCELLED_PAYMENT = "Đã hủy";
const NEXT_STATUSES = {
  "Chờ nhận": ["Đã nhận", "Từ chối"],
  "Đã nhận": ["Đang di chuyển"],
  "Đang di chuyển": ["Đang thực hiện"],
  "Đang thực hiện": ["Hoàn thành"]
};
const INACTIVE_STATUSES = ["đã hủy", "hoàn tất", "hoàn thành", "từ chối", "cancelled", "completed"];

const checklistByDomain = {
  Cleaning: ["Chụp ảnh trước", "Vệ sinh theo gói dịch vụ", "Dọn khu vực làm việc", "Chụp ảnh sau"],
  Repair: ["Chẩn đoán lỗi", "Báo giá linh kiện", "Sửa chữa và chạy thử", "Khách nghiệm thu"],
  Appliance: ["Kiểm tra tổng quát", "Vệ sinh và bảo trì", "Chạy thử thiết bị", "Khuyến nghị sử dụng"]
};

export function createId(prefix) {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${timestamp}${random}`;
}

const normalize = (value = "") => String(value).trim().toLowerCase().replace(/\s+/g, " ");

export const isActiveStatus = (status) => !INACTIVE_STATUSES.includes(normalize(status));

/** Stops a stale screen from moving a job backwards or reopening a finished one. */
export const canMoveTo = (job, status) => (NEXT_STATUSES[job.status] || []).includes(status);

export const canShareLocation = (job) => LIVE_LOCATION_STATUSES.includes(job?.status);

export function toIsoOrNull(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

const vnDateKey = (date) => new Date(date.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);

/** Older records only hold text such as "Hôm nay, 15:30", which is relative to when they were created. */
export function scheduleFromText(time, createdAt) {
  const match = /^(.*?),\s*(\d{1,2}):(\d{2})$/.exec(String(time || "").trim());
  if (!match) return null;

  const [, day, hour, minute] = match;
  const clock = `${hour.padStart(2, "0")}:${minute}:00${VN_OFFSET}`;
  const calendar = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(day);

  if (calendar) {
    const [, d, m, y] = calendar;
    return toIsoOrNull(`${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T${clock}`);
  }

  const created = new Date(createdAt || Number.NaN);
  const offset = { "hôm nay": 0, "ngày mai": 1 }[normalize(day)];
  if (offset === undefined || Number.isNaN(created.getTime())) return null;

  return toIsoOrNull(`${vnDateKey(new Date(created.getTime() + offset * DAY_MS))}T${clock}`);
}

/** Fills fields that records created by the previous version do not have. */
export function upgradeRecords(db) {
  for (const item of [...(db.bookings || []), ...(db.technicianJobs || [])]) {
    item.scheduledAt ??= scheduleFromText(item.time, item.createdAt);
  }
  for (const payment of db.payments || []) {
    const booking = (db.bookings || []).find(
      (item) => item.id === payment.bookingId && (item.userId ?? null) === (payment.userId ?? null)
    );
    if (booking && !booking.paymentId && payment.status !== CANCELLED_PAYMENT) {
      booking.paymentId = payment.id;
      booking.paidAt = payment.createdAt;
    }
  }
  return db;
}

function sameSlot(item, slot) {
  if (slot.scheduledAt && item.scheduledAt) {
    return Math.abs(Date.parse(item.scheduledAt) - Date.parse(slot.scheduledAt)) < VISIT_MS;
  }
  return Boolean(slot.time) && normalize(item.time) === normalize(slot.time);
}

export function bookedTechnicianNames(db, slot) {
  const fromBookings = db.bookings
    .filter((item) => item.technician && sameSlot(item, slot) && isActiveStatus(item.status))
    .map((item) => item.technician);
  const fromJobs = db.technicianJobs
    .filter((item) => sameSlot(item, slot) && isActiveStatus(item.status))
    .map((item) => db.technicians.find((technician) => technician.id === item.technicianId)?.name)
    .filter(Boolean);
  return Array.from(new Set([...fromBookings, ...fromJobs]));
}

/** Creates the technician's job once. Technicians without an account get none. */
export function ensureJobForBooking(db, booking) {
  const existing = db.technicianJobs.find((job) => job.bookingId === booking.id);
  if (existing) return existing;

  const technician = db.technicians.find((item) => item.name === booking.technician);
  if (!technician) return null;

  const profile = db.profiles.find((item) => item.id === booking.userId);
  const now = new Date().toISOString();
  const job = {
    id: `HC-${booking.id.replace(/^BK-/, "")}`,
    bookingId: booking.id,
    technicianId: technician.id,
    service: booking.service,
    customer: profile?.name || "Khách hàng",
    phone: profile?.phone || "",
    address: booking.address,
    time: booking.time,
    scheduledAt: booking.scheduledAt,
    status: "Chờ nhận",
    fee: booking.amount,
    cashDue: booking.cashDue,
    priority: booking.priority || "Tiêu chuẩn",
    note: booking.note,
    checklist: checklistByDomain[booking.domain] || checklistByDomain.Appliance,
    history: [{ status: "Chờ nhận", at: now }],
    createdAt: now
  };
  db.technicianJobs.push(job);
  return job;
}

/** Cash is collected when the visit ends, and is never owed for a visit that was declined. */
function settleCash(db, job, booking, status) {
  if (!booking?.cashDue || !["Hoàn thành", "Từ chối"].includes(status)) return;

  const payment = db.payments.find((item) => item.id === booking.paymentId);
  if (payment) payment.status = status === "Hoàn thành" ? "Thành công" : CANCELLED_PAYMENT;
  if (status === "Từ chối") {
    delete booking.paymentId;
    delete booking.paidAt;
  }
  delete booking.cashDue;
  delete job.cashDue;
}

export function applyJobStatus(db, job, status, technician, at = new Date().toISOString()) {
  job.status = status;
  job.updatedAt = at;
  job.history = [...(job.history || []), { status, at }];

  const booking = db.bookings.find((item) => item.id === job.bookingId);
  if (booking) {
    booking.status = status;
    booking.technician = technician.name;
  }

  settleCash(db, job, booking, status);

  const reminder = job.bookingId && (db.reminders || []).find((item) => item.bookingId === job.bookingId);
  if (reminder && status === "Từ chối") {
    // The maintenance still has to happen, so it can be booked again.
    reminder.status = "pending";
    delete reminder.bookingId;
  }
  if (reminder && status === "Hoàn thành") {
    reminder.status = "done";
    reminder.completedAt = at;
  }
}

/** Records payment on the booking without hiding the progress of a job already under way. */
export function markBookingPaid(db, booking, payment) {
  const job = db.technicianJobs.find((item) => item.bookingId === booking.id);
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
    booking.status = booking.cashDue ? "Chờ kỹ thuật viên tiếp nhận" : "Đã thanh toán";
    ensureJobForBooking(db, booking);
  }
}

export function trackingForBooking(db, booking) {
  const job = db.technicianJobs.find((item) => item.bookingId === booking.id) || null;
  const technician = db.technicians.find((item) => item.id === job?.technicianId);
  const location =
    job && LIVE_LOCATION_STATUSES.includes(job.status)
      ? db.technicianLocations
          .filter((item) => item.jobId === job.id && item.technicianId === job.technicianId)
          .at(-1)
      : null;
  const report = job?.reportId ? db.technicianReports.find((item) => item.id === job.reportId) : null;

  return {
    booking,
    job: job && { id: job.id, status: job.status, history: job.history || [] },
    technician: technician
      ? { name: technician.name, role: technician.role, phone: technician.phone, rating: technician.rating }
      : null,
    location: location
      ? { lat: location.lat, lng: location.lng, accuracy: location.accuracy, createdAt: location.createdAt }
      : null,
    report: report
      ? { beforePhoto: report.beforePhoto, afterPhoto: report.afterPhoto, note: report.note }
      : null
  };
}
