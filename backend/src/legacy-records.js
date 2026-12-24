// Completes data files written by earlier versions, so they can still be opened with DB_PATH.
import { CANCELLED_PAYMENT, WAITING_PAYMENT, toIsoOrNull, vnDateKey } from "./booking-jobs.js";
import { technicians } from "./sample-people.js";
import { catalogue } from "./seed-data.js";

const DAY_MS = 86_400_000;
const WEEKDAYS = ["chủ nhật", "thứ 2", "thứ 3", "thứ 4", "thứ 5", "thứ 6", "thứ 7"];
const COLLECTIONS = [
  "users", "profiles", "bookings", "payments", "devices", "reminders", "alerts", "paymentMethods", "addresses", "vouchers",
  "technicianJobs", "technicianLocations", "technicianReports", "reviews", "messages"
];

/** Older records only hold text such as "Hôm nay, 15:30", which is relative to when they were created. */
export function scheduleFromText(time, createdAt) {
  const match = /^(.*?),\s*(\d{1,2}):(\d{2})$/.exec(String(time || "").trim());
  if (!match) return null;

  const [, day, hour, minute] = match;
  const clock = `${hour.padStart(2, "0")}:${minute}:00+07:00`;
  const calendar = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(day);
  if (calendar) {
    const [, d, m, y] = calendar;
    return toIsoOrNull(`${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}T${clock}`);
  }

  const created = new Date(createdAt || Number.NaN);
  if (Number.isNaN(created.getTime())) return null;
  const text = day.trim().toLowerCase();
  const today = new Date(`${vnDateKey(created)}T00:00:00Z`).getUTCDay();
  const weekday = WEEKDAYS.indexOf(text);
  const offset = weekday >= 0 ? (weekday - today + 7) % 7 : { "hôm nay": 0, "ngày mai": 1 }[text];
  if (offset === undefined) return null;
  return toIsoOrNull(`${vnDateKey(new Date(created.getTime() + offset * DAY_MS))}T${clock}`);
}

export function upgradeRecords(db) {
  for (const [key, value] of Object.entries(catalogue)) db[key] ??= structuredClone(value);
  for (const key of COLLECTIONS) if (!Array.isArray(db[key])) db[key] = [];
  db.services = db.services.filter((item) => item.domain !== "Tracking");

  db.technicians = Array.isArray(db.technicians) ? db.technicians : [];
  for (const person of technicians) {
    const saved = db.technicians.find((item) => item.id === person.id);
    if (!saved) db.technicians.push(structuredClone(person));
    else for (const [key, value] of Object.entries(person)) saved[key] ??= structuredClone(value);
  }

  for (const item of [...db.bookings, ...db.technicianJobs]) item.scheduledAt ??= scheduleFromText(item.time, item.createdAt);
  for (const payment of db.payments) {
    const booking = db.bookings.find((item) => item.id === payment.bookingId && item.userId === payment.userId);
    if (!booking || booking.paymentId || ![undefined, "Thành công", "Đã ghi nhận", "Đặt cọc"].includes(payment.status)) continue;
    if (payment.status === CANCELLED_PAYMENT || ["Đã hủy", "Từ chối"].includes(booking.status)) continue;
    booking.paymentId = payment.id;
    booking.paidAt = payment.createdAt;
    if (booking.status === WAITING_PAYMENT) booking.status = "Đã thanh toán";
  }
  return db;
}
