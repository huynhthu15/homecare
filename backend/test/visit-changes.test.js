import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingBody, dayAt, useApiServer } from "./api-server.js";

const { call, post, put, technicianLogin, register, pay, tracking, jobOf, move, finish } = useApiServer(4093);
const book = async (token, day, extra) => (await post("/bookings", token, bookingBody(dayAt(day), extra))).data;
const cancel = (token, booking) => post(`/bookings/${booking.id}/cancel`, token, { reason: "Bận" });
const schedule = (token, booking, day, technician) =>
  put(`/bookings/${booking.id}/schedule`, token, { scheduledAt: dayAt(day), time: "mới", technician });
const payments = async (token) => (await call("/payments", { token })).data;

test("cancelling refunds online payments and frees the technician", async () => {
  const [token, technician] = [await register("Hủy Lịch"), await technicianLogin()];
  const booking = await book(token, 40);
  await pay(token, booking);
  const cancelled = await cancel(token, booking);
  assert.equal(cancelled.status, 200);
  assert.deepEqual([cancelled.data.status, cancelled.data.cancelReason, cancelled.data.refundedAmount], ["Đã hủy", "Bận", booking.amount]);
  assert.equal((await payments(token))[0].status, "Đã hoàn tiền");
  assert.equal((await jobOf(technician, booking)).status, "Đã hủy");
  assert.equal((await cancel(token, booking)).status, 409);
  assert.equal((await pay(token, booking)).status, 409);
  assert.ok((await book(token, 40)).id);
});

test("cancelling a cash visit leaves nothing owed, and a moving technician cannot be cancelled", async () => {
  const [token, technician] = [await register("Hủy Tiền Mặt"), await technicianLogin()];
  const booking = await book(token, 41);
  await pay(token, booking, "Tiền mặt");
  await cancel(token, booking);
  assert.equal((await payments(token))[0].status, "Đã hủy");
  assert.equal((await jobOf(technician, booking)).cashDue, undefined);

  const second = await book(token, 41);
  await pay(token, second);
  const job = await jobOf(technician, second);
  await move(technician, job, "Đã nhận");
  await move(technician, job, "Đang di chuyển");
  assert.equal((await cancel(token, second)).status, 409);
  assert.equal((await schedule(token, second, 42)).status, 409);
});

test("moving a visit asks the same technician again and keeps the payment", async () => {
  const [token, technician] = [await register("Đổi Giờ"), await technicianLogin()];
  const booking = await book(token, 43);
  await pay(token, booking);
  await move(technician, await jobOf(technician, booking), "Đã nhận");
  const moved = await schedule(token, booking, 44);
  assert.equal(moved.status, 200);
  assert.deepEqual([moved.data.status, moved.data.scheduledAt], ["Đã thanh toán", dayAt(44)]);
  const job = await jobOf(technician, booking);
  assert.deepEqual([job.status, job.scheduledAt], ["Chờ nhận", dayAt(44)]);
  assert.equal((await schedule(token, booking, -1)).status, 400);
  assert.equal((await schedule(token, booking, 45, "Lê Hoàng An")).status, 400);
});

test("urgency belongs to the time first promised", async () => {
  const [token, technician] = [await register("Gấp"), await technicianLogin()];
  const urgent = await book(token, 54, { priority: "Khẩn cấp" });
  await pay(token, urgent);
  assert.equal((await jobOf(technician, urgent)).priority, "Khẩn cấp");
  assert.equal((await schedule(token, urgent, 54, "Đặng Hoài Nam")).data.priority, "Khẩn cấp");
  assert.equal((await schedule(token, urgent, 55)).data.priority, undefined);
  assert.equal((await jobOf(await technicianLogin("TEC-018"), urgent)).priority, "Tiêu chuẩn");
});

test("another technician can take over a declined visit without paying again", async () => {
  const [token, first, second] = [await register("Đổi Người"), await technicianLogin(), await technicianLogin("TEC-018")];
  const booking = await book(token, 46);
  await pay(token, booking);
  await move(first, await jobOf(first, booking), "Từ chối");
  assert.equal((await schedule(token, booking, 46, "Phạm Quốc Việt")).status, 409);

  const taken = await schedule(token, booking, 46, "Đặng Hoài Nam");
  assert.deepEqual([taken.status, taken.data.status, taken.data.technician], [200, "Đã thanh toán", "Đặng Hoài Nam"]);
  assert.equal((await payments(token))[0].status, "Thành công");
  assert.equal((await finish(second, booking)).status, 201);
  assert.equal((await tracking(token, booking)).technician.name, "Đặng Hoài Nam");
  assert.equal((await jobOf(first, booking)).status, "Từ chối");
});

test("a declined cash visit goes to the next technician with the cash still due", async () => {
  const [token, technician] = [await register("Từ Chối Tiền Mặt"), await technicianLogin()];
  const booking = await book(token, 47);
  await pay(token, booking, "Tiền mặt");
  await move(technician, await jobOf(technician, booking), "Từ chối");
  const moved = (await schedule(token, booking, 47, "Đặng Hoài Nam")).data;
  assert.deepEqual([moved.status, moved.cashDue], ["Chờ kỹ thuật viên tiếp nhận", booking.amount]);
  const next = await technicianLogin("TEC-018");
  assert.equal((await jobOf(next, booking)).cashDue, booking.amount);
  await finish(next, booking);
  const [payment] = await payments(token);
  assert.equal(payment.status, "Thành công");
  assert.ok(payment.collectedAt);
});

test("the warranty gives one free visit at a time", async () => {
  const [token, technician] = [await register("Bảo Hành"), await technicianLogin()];
  const repair = await book(token, 48, { service: "Sửa máy giặt", serviceId: "repair-washer", domain: "Repair" });
  const ask = (booking, note = "Vẫn rung") => post(`/bookings/${booking.id}/warranty`, token, { note, scheduledAt: dayAt(49) });
  assert.equal((await ask(repair)).status, 409);
  await pay(token, repair);
  await finish(technician, repair);

  assert.equal((await ask(repair, " ")).status, 400);
  const visit = await ask(repair);
  assert.equal(visit.status, 201);
  assert.deepEqual([visit.data.amount, visit.data.status, visit.data.technician], [0, "Chờ kỹ thuật viên tiếp nhận", "Phạm Quốc Việt"]);
  assert.equal((await jobOf(technician, visit.data)).warranty, true);
  assert.equal((await ask(repair)).status, 409);
  await move(technician, await jobOf(technician, visit.data), "Từ chối");
  assert.equal((await ask(repair)).status, 409);
  assert.equal((await schedule(token, visit.data, 53)).status, 200);
  await finish(technician, visit.data);
  assert.equal((await tracking(token, visit.data)).booking.warrantyUntil, undefined);

  const cleaning = await book(token, 50);
  await pay(token, cleaning);
  await finish(technician, cleaning);
  assert.equal((await ask(cleaning)).status, 409);
});

test("long services keep the technician busy for their whole length", async () => {
  const token = await register("Dọn Nhà");
  const at = async (clock, extra) => (await post("/bookings", token, bookingBody(dayAt(51, clock), extra))).status;
  const moveIn = { service: "Vệ sinh nhà mới", serviceId: "cleaning-move-in" };
  assert.equal(await at("08:00", moveIn), 201);
  assert.equal(await at("11:30"), 409);
  assert.equal(await at("12:30"), 201);
  assert.equal(await at("10:00", { ...moveIn, technician: "Đặng Hoài Nam" }), 201);
});

test("a visit that never happened cannot be paid, only moved", async () => {
  const token = (await post("/auth/login", undefined, { email: "long.vu@example.com", password: "123456" })).data.token;
  const missed = (await call("/bookings", { token })).data.find((item) => item.id === "BK-24086");
  assert.equal((await pay(token, missed)).status, 409);
  assert.equal((await schedule(token, missed, 52)).status, 200);
  assert.equal((await pay(token, missed)).status, 201);
});
