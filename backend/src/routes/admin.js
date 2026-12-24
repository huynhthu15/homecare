import { technicianAccount } from "../accounts.js";
import { cancelBooking, moveBooking } from "../booking-changes.js";
import { isActiveStatus, vnDateKey } from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, put, text } from "./route.js";
import { trackingFor } from "./visits.js";

const role = "admin";
const DOMAINS = ["Cleaning", "Repair", "Appliance"];
const bookingOf = (db, id) => db.bookings.find((item) => item.id === id) || refuse(404, "Không tìm thấy lịch hẹn");
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

function withPeople(db, booking) {
  const profile = db.profiles.find((item) => item.id === booking.userId);
  const payment = db.payments.find((item) => item.id === booking.paymentId);
  return {
    ...booking, customer: profile?.name || "Khách hàng", phone: profile?.phone || "",
    payment: payment ? { id: payment.id, method: payment.gateway || payment.method, amount: payment.amount, status: payment.status } : null
  };
}

function saveService(service, body) {
  const next = {
    title: text(body.title, service.title), description: text(body.description, service.description), price: Math.round(Number(body.price ?? service.price)),
    duration: body.minutes === undefined ? service.duration : `${Math.round(Number(body.minutes))} phút`, active: body.active ?? service.active ?? true
  };
  if (!next.title || !next.description) refuse(400, "Tên và mô tả dịch vụ là bắt buộc");
  if (!(next.price >= 10_000 && next.price <= 100_000_000)) refuse(400, "Giá cần từ 10.000 đ đến 100.000.000 đ");
  if (!(Number.parseInt(next.duration, 10) >= 15 && Number.parseInt(next.duration, 10) <= 480)) refuse(400, "Thời lượng cần từ 15 đến 480 phút");
  return Object.assign(service, next);
}

function saveVoucher(voucher, body) {
  const next = {
    title: text(body.title, voucher.title), description: text(body.description, voucher.description), discount: Math.round(Number(body.discount ?? voucher.discount)),
    minAmount: Math.round(Number(body.minAmount ?? voucher.minAmount ?? 0)), domain: text(body.domain, voucher.domain), expiresAt: text(body.expiresAt, voucher.expiresAt),
    active: body.active ?? voucher.active ?? true
  };
  if (!next.title || !isDay(next.expiresAt)) refuse(400, "Tên ưu đãi và ngày hết hạn là bắt buộc");
  if (!(next.discount >= 1000) || !(next.minAmount >= 0)) refuse(400, "Mức giảm cần từ 1.000 đ và mức tối thiểu không được âm");
  if (next.domain && !DOMAINS.includes(next.domain)) refuse(400, "Nhóm dịch vụ không hợp lệ");
  return Object.assign(voucher, next);
}

const slug = (title) =>
  title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export const adminRoutes = [
  get("/admin/bookings", role, ({ db }) => db.bookings.filter((item) => item.status !== "Nội bộ").map((item) => withPeople(db, item))),
  get("/admin/bookings/:id", role, ({ db, params }) => {
    const booking = bookingOf(db, params.id);
    return { ...trackingFor(db, booking), booking: withPeople(db, booking) };
  }),
  put("/admin/bookings/:id/schedule", role, ({ db, params, body }) => withPeople(db, moveBooking(db, bookingOf(db, params.id), body))),
  post("/admin/bookings/:id/cancel", role, ({ db, params, body }) =>
    withPeople(db, cancelBooking(db, bookingOf(db, params.id), { reason: text(body.reason) || "HomeCare hủy lịch", by: "admin" }))),
  get("/admin/payments", role, ({ db }) => db.payments.filter((item) => item.amount > 0)),

  get("/admin/technicians", role, ({ db }) =>
    db.technicians.map((item) => {
      const jobs = db.technicianJobs.filter((job) => job.technicianId === item.id && isActiveStatus(job.status));
      const today = vnDateKey(new Date());
      return { ...technicianAccount(item), openJobs: jobs.length, todayJobs: jobs.filter((job) => job.scheduledAt && vnDateKey(new Date(job.scheduledAt)) === today).length };
    })),
  put("/admin/technicians/:id", role, ({ db, params, body }) => {
    const technician = db.technicians.find((item) => item.id === params.id) || refuse(404, "Không tìm thấy kỹ thuật viên");
    technician.active = Boolean(body.active);
    return technicianAccount(technician);
  }),

  get("/admin/customers", role, ({ db }) =>
    db.users.filter((item) => (item.role || "customer") === "customer").map((item) => {
      const profile = db.profiles.find((other) => other.id === item.id);
      const bookings = db.bookings.filter((booking) => booking.userId === item.id);
      return {
        id: item.id, name: profile?.name || item.name, email: item.email, phone: profile?.phone || "", address: profile?.address || "", createdAt: item.createdAt,
        bookings: bookings.length, finished: bookings.filter((booking) => ["Hoàn thành", "Hoàn tất"].includes(booking.status)).length,
        spent: db.payments.filter((payment) => payment.userId === item.id && payment.status === "Thành công").reduce((sum, payment) => sum + payment.amount, 0),
        lastBookingAt: bookings.map((booking) => booking.createdAt).sort().at(-1) || null
      };
    })),

  get("/admin/services", role, ({ db }) => db.services),
  post("/admin/services", role, ({ db, body }) => {
    const domain = text(body.domain);
    if (!DOMAINS.includes(domain)) refuse(400, "Nhóm dịch vụ không hợp lệ");
    const service = saveService({ rating: 0, ratingCount: 0, includes: [], domain }, { ...body, minutes: body.minutes ?? 0 });
    const base = `${domain.toLowerCase()}-${slug(service.title) || "dich-vu"}`;
    let [id, number] = [base, 2];
    while (db.services.some((item) => item.id === id)) id = `${base}-${number++}`;
    db.services.push({ id, ...service });
    return created(db.services.at(-1));
  }),
  put("/admin/services/:id", role, ({ db, params, body }) =>
    saveService(db.services.find((item) => item.id === params.id) || refuse(404, "Không tìm thấy dịch vụ"), body)),

  get("/admin/vouchers", role, ({ db }) =>
    db.vouchers.map((item) => ({ ...item, used: db.bookings.filter((booking) => booking.voucher === item.code && booking.status !== "Đã hủy").length }))),
  post("/admin/vouchers", role, ({ db, body }) => {
    const code = text(body.code).toUpperCase();
    if (!/^[A-Z0-9]{4,16}$/.test(code)) refuse(400, "Mã ưu đãi gồm 4 đến 16 chữ cái không dấu hoặc chữ số");
    if (db.vouchers.some((item) => item.code === code)) refuse(409, "Mã ưu đãi này đã có");
    const voucher = saveVoucher({ code, description: "", domain: "" }, body);
    db.vouchers.push(voucher);
    return created({ ...voucher, used: 0 });
  }),
  put("/admin/vouchers/:code", role, ({ db, params, body }) =>
    saveVoucher(db.vouchers.find((item) => item.code === params.code) || refuse(404, "Không tìm thấy ưu đãi"), body))
];
