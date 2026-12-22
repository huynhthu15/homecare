import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, before, test } from "node:test";
import { scheduleFromText } from "../src/booking-jobs.js";

const PORT = 4099;
const BASE = `http://127.0.0.1:${PORT}`;
let server;
let folder;

async function call(path, { token, method = "GET", body } = {}) {
  const response = await fetch(BASE + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body)
  });
  return { status: response.status, data: await response.json() };
}

const login = async (email) =>
  (await call("/auth/login", { method: "POST", body: { email, password: "123456" } })).data.token;
const technicianLogin = async () =>
  (await call("/technician/login", { method: "POST", body: { code: "TECH-088", password: "123456" } })).data.token;

const bookingBody = (scheduledAt, extra = {}) => ({
  service: "Vệ sinh máy lạnh",
  domain: "Cleaning",
  time: "lịch thử",
  scheduledAt,
  technician: "Phạm Quốc Việt",
  amount: 200000,
  address: "12 Nguyễn Văn Linh",
  ...extra
});

before(async () => {
  folder = await mkdtemp(join(tmpdir(), "homecare-"));
  server = spawn(process.execPath, ["backend/src/server.js"], {
    env: { ...process.env, PORT: String(PORT), DB_PATH: join(folder, "db.json") },
    stdio: ["ignore", "pipe", "inherit"]
  });
  await new Promise((resolve) => server.stdout.once("data", resolve));
});

after(async () => {
  server.kill();
  await rm(folder, { recursive: true, force: true });
});

test("legacy text schedules resolve against the creation date in Vietnam time", () => {
  assert.equal(scheduleFromText("Hôm nay, 15:30", "2026-06-22T18:00:00Z"), "2026-06-23T08:30:00.000Z");
  assert.equal(scheduleFromText("Ngày mai, 09:00", "2026-06-22T03:00:00Z"), "2026-06-23T02:00:00.000Z");
  assert.equal(scheduleFromText("27/6/2026, 09:30"), "2026-06-27T02:30:00.000Z");
  assert.equal(scheduleFromText("Thứ 6, 14:00", "2026-06-22T03:00:00Z"), null);
});

test("a paid booking becomes a job whose progress the customer can follow", async () => {
  const customer = await login("khang.nguyen@example.com");
  const technician = await technicianLogin();
  const { data: booking } = await call("/bookings", {
    token: customer, method: "POST", body: bookingBody("2030-01-05T02:30:00.000Z")
  });

  assert.equal((await call(`/bookings/${booking.id}/tracking`, { token: customer })).data.job, null);

  const pay = () => call("/payments", {
    token: customer, method: "POST",
    body: { bookingId: booking.id, service: booking.service, method: "VNPay", amount: 200000 }
  });
  assert.equal((await pay()).status, 201);
  assert.equal((await pay()).status, 409);

  const jobs = (await call("/technician/jobs", { token: technician })).data.filter((job) => job.bookingId === booking.id);
  assert.equal(jobs.length, 1);
  const [job] = jobs;

  const sendLocation = () => call("/technician/location", {
    token: technician, method: "POST", body: { lat: 10.73, lng: 106.72, jobId: job.id }
  });
  await call(`/technician/jobs/${job.id}/status`, { token: technician, method: "PUT", body: { status: "Đã nhận" } });
  assert.equal((await sendLocation()).status, 409);
  assert.equal((await call(`/bookings/${booking.id}/tracking`, { token: customer })).data.location, null);

  await call(`/technician/jobs/${job.id}/status`, { token: technician, method: "PUT", body: { status: "Đang di chuyển" } });
  assert.equal((await sendLocation()).status, 201);
  const live = (await call(`/bookings/${booking.id}/tracking`, { token: customer })).data;
  assert.equal(live.booking.status, "Đang di chuyển");
  assert.equal(live.location.lat, 10.73);
  assert.deepEqual(live.job.history.map((item) => item.status), ["Chờ nhận", "Đã nhận", "Đang di chuyển"]);

  const setStatus = (status) =>
    call(`/technician/jobs/${job.id}/status`, { token: technician, method: "PUT", body: { status } });
  assert.equal((await setStatus("Đang thực hiện")).status, 200);
  await call(`/technician/jobs/${job.id}/report`, {
    token: technician, method: "POST", body: { beforePhoto: "a", afterPhoto: "b", note: "Xong" }
  });
  const done = (await call(`/bookings/${booking.id}/tracking`, { token: customer })).data;
  assert.equal(done.booking.status, "Hoàn thành");
  assert.equal(done.location, null);
  assert.equal(done.report.note, "Xong");
  assert.equal((await setStatus("Từ chối")).status, 409);
  assert.equal((await sendLocation()).status, 409);
});

test("tracking is refused to anonymous visitors and other customers", async () => {
  assert.equal((await call("/bookings/BK-24061/tracking")).status, 401);
  assert.equal((await call("/bookings/BK-24061/tracking", { token: await login("linh.tran@example.com") })).status, 404);
});

test("a technician cannot be booked twice for the same instant", async () => {
  const token = await login("linh.tran@example.com");
  const scheduledAt = "2030-02-01T02:30:00.000Z";
  assert.equal((await call("/bookings", { token, method: "POST", body: bookingBody(scheduledAt) })).status, 201);
  assert.equal((await call("/bookings", { token, method: "POST", body: bookingBody(scheduledAt, { time: "khác chữ" }) })).status, 409);
  assert.equal((await call("/bookings", { token, method: "POST", body: bookingBody("2030-02-02T02:30:00.000Z") })).status, 201);
});

test("paying for a reminder booking keeps the job status", async () => {
  const token = await login("linh.tran@example.com");
  const { data: booking } = await call("/bookings", {
    token, method: "POST", body: bookingBody("2030-03-01T02:30:00.000Z", { source: "reminder", reminderId: "RM-LINH-001" })
  });
  await call("/payments", { token, method: "POST", body: { bookingId: booking.id, service: "x", method: "MoMo", amount: 1 } });
  const { data } = await call(`/bookings/${booking.id}/tracking`, { token });
  assert.equal(data.booking.status, "Chờ kỹ thuật viên tiếp nhận");
  assert.ok(data.booking.paymentId);
  assert.equal(data.job.status, "Chờ nhận");
});

test("concurrent writes are all kept", async () => {
  const token = await login("linh.tran@example.com");
  const before = (await call("/reminders", { token })).data.length;
  await Promise.all(Array.from({ length: 10 }, (_, index) =>
    call("/reminders", { token, method: "POST", body: { title: `Việc ${index}`, dueDate: "2030-01-01" } })));
  assert.equal((await call("/reminders", { token })).data.length, before + 10);
});

test("the profile address is saved", async () => {
  const token = await login("linh.tran@example.com");
  await call("/profile", { token, method: "PUT", body: { address: "1 Lê Lợi" } });
  assert.equal((await call("/profile", { token })).data.address, "1 Lê Lợi");
});

test("a customer cannot pay for someone else's booking", async () => {
  const owner = await login("khang.nguyen@example.com");
  const { data: booking } = await call("/bookings", { token: owner, method: "POST", body: bookingBody("2030-04-01T02:30:00.000Z") });
  const payment = await call("/payments", {
    token: await login("linh.tran@example.com"), method: "POST",
    body: { bookingId: booking.id, service: "x", method: "MoMo", amount: 1 }
  });
  assert.equal(payment.status, 404);
  assert.equal((await call(`/bookings/${booking.id}/tracking`, { token: owner })).data.booking.paymentId, undefined);
});

test("the phone number can be cleared", async () => {
  const token = await login("linh.tran@example.com");
  await call("/profile", { token, method: "PUT", body: { phone: "" } });
  assert.equal((await call("/profile", { token })).data.phone, "");
});

test("a declined maintenance visit makes its reminder bookable again", async () => {
  const token = await login("khang.nguyen@example.com");
  const technician = await technicianLogin();
  const { data: reminder } = await call("/reminders", { token, method: "POST", body: { title: "Lau quạt", dueDate: "2030-05-01" } });
  const { data: booking } = await call("/bookings", {
    token, method: "POST", body: bookingBody("2030-05-01T02:30:00.000Z", { source: "reminder", reminderId: reminder.id })
  });
  const find = async () => (await call("/reminders", { token })).data.find((item) => item.id === reminder.id);
  assert.equal((await find()).status, "scheduled");

  const { job } = (await call(`/bookings/${booking.id}/tracking`, { token })).data;
  await call(`/technician/jobs/${job.id}/status`, { token: technician, method: "PUT", body: { status: "Từ chối" } });
  assert.equal((await find()).status, "pending");
  assert.equal((await find()).bookingId, undefined);
});
