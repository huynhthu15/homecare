import { technicianAccount } from "../accounts.js";
import { applyJobStatus, canMoveTo, canShareLocation, contactOf, createId, isActiveStatus, vnDateKey } from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, put, text } from "./route.js";

const role = "technician";
const STATUSES = ["Chờ nhận", "Đã nhận", "Từ chối", "Đang di chuyển", "Đang thực hiện", "Hoàn thành"];
const STALE = "Công việc đã đổi trạng thái. Hãy xem lại trạng thái mới nhất.";
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));

const jobsOf = (db, technician) => db.technicianJobs.filter((job) => job.technicianId === technician.id);
const jobOf = (db, technician, id) => jobsOf(db, technician).find((job) => job.id === id) || refuse(404, "Không tìm thấy công việc");

/** A job with the customer's current contact details and, once finished, the review it received. */
const present = (db, job) => {
  const booking = db.bookings.find((item) => item.id === job.bookingId);
  const review = job.status === "Hoàn thành" && db.reviews.find((item) => item.bookingId === job.bookingId);
  return { ...job, ...contactOf(db, booking, job), ...(review && { review: { rating: review.rating, comment: review.comment } }) };
};

export const technicianRoutes = [
  get("/technician/me", role, ({ technician }) => ({ technician: technicianAccount(technician) })),
  get("/technician/jobs", role, ({ db, technician }) => jobsOf(db, technician).map((job) => present(db, job))),

  put("/technician/jobs/:id/status", role, ({ db, technician, params, body }) => {
    const job = jobOf(db, technician, params.id);
    const status = text(body.status);
    if (!STATUSES.includes(status)) refuse(400, "Trạng thái công việc không hợp lệ");
    if (!canMoveTo(job, status)) refuse(409, STALE);
    if (status === "Hoàn thành") refuse(400, "Hãy gửi báo cáo có ảnh để hoàn thành công việc");
    applyJobStatus(db, job, status, technician);
    return job;
  }),

  post("/technician/jobs/:id/report", role, ({ db, technician, params, body }) => {
    const job = jobOf(db, technician, params.id);
    const report = {
      id: createId("RPT"), technicianId: technician.id, jobId: job.id, beforePhoto: String(body.beforePhoto || ""), afterPhoto: String(body.afterPhoto || ""),
      note: text(body.note), completedAt: new Date().toISOString()
    };
    if (!report.beforePhoto || !report.afterPhoto) refuse(400, "Cần ảnh trước và ảnh sau để hoàn thành công việc");
    if (!canMoveTo(job, "Hoàn thành")) refuse(409, STALE);
    db.technicianReports.push(report);
    applyJobStatus(db, job, "Hoàn thành", technician, report.completedAt);
    job.reportId = report.id;
    return created({ report, job });
  }),

  post("/technician/location", role, ({ db, technician, body }) => {
    const { lat, lng } = { lat: Number(body.lat), lng: Number(body.lng) };
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) refuse(400, "Tọa độ vị trí không hợp lệ");
    // The app stops sharing when it is refused, even if the screen that started it is gone.
    const job = jobsOf(db, technician).find((item) => item.id === body.jobId);
    if (!canShareLocation(job)) refuse(409, "Chỉ chia sẻ được vị trí khi đang di chuyển hoặc đang làm việc");
    const location = { id: createId("LOC"), technicianId: technician.id, jobId: job.id, lat, lng, accuracy: text(body.accuracy), createdAt: new Date().toISOString() };
    // Only the latest position is ever shown, so older ones of the same job are dropped.
    db.technicianLocations = [...db.technicianLocations.filter((item) => item.jobId !== job.id), location];
    return created(location);
  }),

  put("/technician/days-off", role, ({ db, technician, body }) => {
    const date = text(body.date);
    if (!isDay(date) || date < vnDateKey(new Date())) refuse(400, "Chỉ đăng ký nghỉ cho hôm nay hoặc ngày sắp tới");
    // Bookings still waiting for payment hold the day as well.
    const visits = db.bookings.filter((item) =>
      item.technician === technician.name && isActiveStatus(item.status) && item.scheduledAt && vnDateKey(new Date(item.scheduledAt)) === date);
    if (body.off && visits.length > 0) refuse(409, `Ngày này bạn còn ${visits.length} lịch hẹn, tính cả lịch khách chưa thanh toán, nên chưa đăng ký nghỉ được.`);
    technician.daysOff = [...new Set((technician.daysOff || []).filter((item) => item !== date).concat(body.off ? date : []))].sort();
    return { daysOff: technician.daysOff };
  })
];
