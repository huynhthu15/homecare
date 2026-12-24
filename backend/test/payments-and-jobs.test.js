import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingBody, dayAt, useApiServer } from "./api-server.js";

const { call, post, technicianLogin, register, pay, tracking, jobOf, move, report, finish } = useApiServer(4094);

const book = async (token, day, extra) => (await post("/bookings", token, bookingBody(dayAt(30 + Number(day)), extra))).data;

test("a payment must cover the booking", async () => {
  const token = await register("Trả Thiếu");
  const booking = await book(token, "02");
  assert.equal((await pay(token, booking, "VNPay", 1)).status, 400);
  assert.equal((await pay(token, booking, "VNPay", "abc")).status, 400);
  assert.equal((await pay(token, booking)).status, 201);
});

test("cash stays due until the technician finishes the visit", async () => {
  const [token, technician] = [await register("Tiền Mặt"), await technicianLogin()];
  const booking = await book(token, "03");
  assert.equal((await pay(token, booking, "Tiền mặt", 203000)).data.status, "Chờ thu tiền mặt");

  const waiting = (await tracking(token, booking)).booking;
  assert.equal(waiting.status, "Chờ kỹ thuật viên tiếp nhận");
  assert.equal(waiting.cashDue, 203000);
  const job = await jobOf(technician, booking);
  assert.equal(job.cashDue, 203000);

  assert.equal((await finish(technician, booking)).status, 201);
  assert.equal((await tracking(token, booking)).booking.cashDue, undefined);
  assert.equal((await call("/payments", { token })).data[0].status, "Thành công");
});

test("cash is no longer due when the visit is declined", async () => {
  const [token, technician] = [await register("Bị Từ Chối"), await technicianLogin()];
  const booking = await book(token, "04");
  await pay(token, booking, "Tiền mặt");
  await move(technician, await jobOf(technician, booking), "Từ chối");

  const declined = (await tracking(token, booking)).booking;
  assert.equal(declined.status, "Từ chối");
  assert.equal(declined.cashDue, undefined);
  assert.equal(declined.paymentId, undefined);
  assert.equal((await call("/payments", { token })).data[0].status, "Đã hủy");
});

test("a technician is busy for the whole visit, not only its first minute", async () => {
  const token = await register("Trùng Giờ");
  const at = async (time) => (await post("/bookings", token, bookingBody(dayAt(35, time)))).status;
  assert.equal(await at("13:00"), 201);
  assert.equal(await at("13:30"), 409);
  assert.equal(await at("12:00"), 409);
  assert.equal(await at("14:30"), 201);
  const { data } = await call(`/technician-availability?scheduledAt=${dayAt(35, "13:30")}`);
  assert.deepEqual(data.bookedTechnicians, ["Phạm Quốc Việt"]);
});

test("a declined slot can be booked again", async () => {
  const [token, technician] = [await register("Đặt Lại"), await technicianLogin()];
  const booking = await book(token, "06");
  await pay(token, booking);
  await move(technician, await jobOf(technician, booking), "Từ chối");
  assert.ok((await book(token, "06")).id);
});

test("a finished maintenance visit completes its reminder", async () => {
  const [token, technician] = [await register("Nhắc Việc"), await technicianLogin()];
  const { data: reminder } = await post("/reminders", token, { title: "Lau", dueDate: "2031-01-07" });
  const booking = await book(token, "07", { source: "reminder", reminderId: reminder.id });
  await finish(technician, booking);
  const [saved] = (await call("/reminders", { token })).data;
  assert.equal(saved.status, "done");
  assert.ok(saved.completedAt);
});

test("jobs only move one step at a time and end once", async () => {
  const [token, technician] = [await register("Từng Bước"), await technicianLogin()];
  const booking = await book(token, "08");
  await pay(token, booking);
  const job = await jobOf(technician, booking);

  assert.equal((await move(technician, job, "Đang thực hiện")).status, 409);
  assert.equal((await move(technician, job, "Bay")).status, 400);
  assert.equal((await move(technician, { id: "HC-NONE" }, "Đã nhận")).status, 404);
  assert.equal((await report(technician, job)).status, 409);
  await finish(technician, booking);
  assert.equal((await report(technician, job)).status, 409);
  assert.equal((await move(technician, job, "Đã nhận")).status, 409);
});

test("reports need both photos and locations need real coordinates", async () => {
  const technician = await technicianLogin("TEC-018");
  const started = (await call("/technician/jobs", { token: technician })).data.find((job) => job.status === "Đang thực hiện");
  assert.equal((await post(`/technician/jobs/${started.id}/report`, technician, { beforePhoto: "a" })).status, 400);
  assert.equal((await post("/technician/location", technician, { lat: "x", lng: 1, jobId: started.id })).status, 400);
  assert.equal((await post("/technician/location", technician, { lat: 10, lng: 106, jobId: started.id })).status, 201);
  assert.equal((await post("/technician/location", technician, { lat: 10, lng: 106, jobId: "khác" })).status, 409);
});
