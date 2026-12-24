import { CASH_DUE, WAITING_PAYMENT, createId, isActiveStatus, isUnderWay, markBookingPaid, vnDateKey } from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, put, text } from "./route.js";

const customer = "customer";
const accountsOf = (db, user) => {
  const gateways = db.paymentGateways.filter((item) => !item.cash).map((item) => item.id);
  return db.paymentMethods.filter((item) => item.userId === user.id && gateways.includes(item.id));
};

/** An unpaid visit lapses at its hour: no technician was sent. */
const isMissed = (booking) =>
  (booking.status === WAITING_PAYMENT && Date.parse(booking.scheduledAt) <= Date.now()) || isActiveStatus(booking.status) && !isUnderWay(booking.status) && booking.scheduledAt && vnDateKey(new Date(booking.scheduledAt)) < vnDateKey(new Date());

export const paymentRoutes = [
  get("/payments", customer, ({ db, user }) => db.payments.filter((item) => item.userId === user.id)),

  post("/payments", customer, ({ db, user, body }) => {
    const booking = db.bookings.find((item) => item.id === body.bookingId && item.userId === user.id);
    const gateway = db.paymentGateways.find((item) => item.name === body.gateway);
    const amount = Number(body.amount || 0);
    if (!booking) refuse(404, "Không tìm thấy lịch hẹn");
    if (!gateway || !(amount > 0)) refuse(400, "Phương thức và số tiền là bắt buộc");
    if (booking.paymentId) refuse(409, "Lịch hẹn này đã được thanh toán");
    if (["Đã hủy", "Từ chối"].includes(booking.status)) refuse(409, "Lịch hẹn này không còn hiệu lực nên không cần thanh toán.");
    if (isMissed(booking)) refuse(409, "Lịch hẹn này đã qua giờ hẹn. Hãy đổi sang giờ khác trước khi thanh toán.");
    if (amount < booking.amount) refuse(400, "Số tiền thấp hơn chi phí của lịch hẹn");

    const payment = {
      id: createId("TXN"), userId: user.id, bookingId: booking.id, service: booking.service, method: gateway.name, gateway: gateway.name,
      gatewayRef: text(body.gatewayRef), amount, status: gateway.cash ? CASH_DUE : "Thành công", createdAt: new Date().toISOString()
    };
    db.payments.push(payment);
    markBookingPaid(db, booking, payment);
    return created(payment);
  }),

  // One saved account per payment gateway; an empty value forgets it.
  get("/payment-methods", customer, ({ db, user }) => accountsOf(db, user)),
  put("/payment-methods/:id", customer, ({ db, user, params, body }) => {
    const gateway = db.paymentGateways.find((item) => item.id === params.id && !item.cash);
    if (!gateway) refuse(404, "Không tìm thấy phương thức thanh toán");
    const accountValue = text(body.accountValue).slice(0, 40);
    db.paymentMethods = db.paymentMethods.filter((item) => item.id !== gateway.id || item.userId !== user.id);
    const saved = { id: gateway.id, userId: user.id, accountValue, updatedAt: new Date().toISOString() };
    if (accountValue) db.paymentMethods.push(saved);
    return saved;
  })
];
