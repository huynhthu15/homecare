import { contactOf, createId, currentJob, isActiveStatus } from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, text } from "./route.js";

const both = ["customer", "technician"];
const MAX_LENGTH = 1000;

/** The caller's visits that have a technician, each with the job that links the two people. */
function visitsOf(db, { user, technician }) {
  return db.bookings
    .filter((booking) => (user ? booking.userId === user.id : true))
    .map((booking) => ({ booking, job: currentJob(db, booking.id) }))
    .filter(({ job }) => job && (user || job.technicianId === technician.id));
}

const isOpen = ({ booking }) => isActiveStatus(booking.status) || booking.status === "Hoàn thành";
/** Another technician on the same visit starts a new conversation. */
const messagesOf = (db, { booking, job }) =>
  db.messages.filter((item) => item.bookingId === booking.id && item.technicianId === job.technicianId);

function summary(db, visit, role) {
  const { booking, job } = visit;
  const messages = messagesOf(db, visit);
  const last = messages.at(-1);
  const technician = db.technicians.find((item) => item.id === job.technicianId);
  const contact = contactOf(db, booking, job);
  return {
    bookingId: booking.id, jobId: job.id, service: booking.service, status: booking.status, scheduledAt: booking.scheduledAt, time: booking.time,
    with: role === "technician" ? contact.customer : technician?.name, phone: role === "technician" ? contact.phone : technician?.phone,
    open: isOpen(visit), unread: messages.filter((item) => item.from !== role && !item.readAt).length,
    last: last ? { from: last.from, text: last.text, createdAt: last.createdAt } : null
  };
}

const visitFor = (context) =>
  visitsOf(context.db, context).find(({ booking }) => booking.id === context.params.id) || refuse(404, "Không tìm thấy cuộc trò chuyện");

export const conversationRoutes = [
  get("/conversations", both, (context) => {
    const { db, role } = context;
    return visitsOf(db, context)
      .map((visit) => summary(db, visit, role))
      .filter((item) => item.last || isActiveStatus(item.status))
      // Newest message first, then visits nobody has written about, soonest first.
      .sort((a, b) => (b.last?.createdAt || "").localeCompare(a.last?.createdAt || "") || (a.scheduledAt || "").localeCompare(b.scheduledAt || ""));
  }),

  // Reading a conversation marks what the other person wrote as read.
  get("/conversations/:id", both, (context) => {
    const { db, role, save } = context;
    const visit = visitFor(context);
    const messages = messagesOf(db, visit);
    const unread = messages.filter((item) => item.from !== role && !item.readAt);
    const now = new Date().toISOString();
    for (const item of unread) item.readAt = now;
    if (unread.length > 0) save();
    return { ...summary(db, visit, role), messages: messages.map(({ technicianId: _technicianId, ...item }) => item) };
  }),

  post("/conversations/:id", both, (context) => {
    const { db, role, body } = context;
    const visit = visitFor(context);
    const content = text(body.text);
    if (!content) refuse(400, "Hãy nhập nội dung tin nhắn");
    if (content.length > MAX_LENGTH) refuse(400, `Tin nhắn dài tối đa ${MAX_LENGTH} ký tự`);
    if (!isOpen(visit)) refuse(409, "Lịch hẹn đã dừng nên không nhắn thêm được.");
    const message = {
      id: createId("MS"), bookingId: visit.booking.id, technicianId: visit.job.technicianId, from: role, text: content, createdAt: new Date().toISOString()
    };
    db.messages.push(message);
    return created(message);
  })
];
