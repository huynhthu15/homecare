import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingBody, dayAt, useApiServer } from "./api-server.js";

const { call, post, put, remove, technicianLogin, register, pay, tracking, jobOf, move, finish } = useApiServer(4092);
const list = async (path, token) => (await call(path, { token })).data;
const day = (days) => dayAt(days).slice(0, 10);

test("repeating reminders come back after they are done", async () => {
  const token = await register("Lặp Lại");
  const { data: reminder } = await post("/reminders", token, { title: "Lau lưới", dueDate: day(1), repeatMonths: 3 });
  await put(`/reminders/${reminder.id}`, token, { dueDate: day(8) });
  assert.equal((await list("/reminders", token))[0].dueDate, day(8));
  await put(`/reminders/${reminder.id}`, token, { status: "done" });
  await put(`/reminders/${reminder.id}`, token, { status: "done" });
  const [done, next, ...rest] = await list("/reminders", token);
  assert.deepEqual([done.status, next.status, rest.length], ["done", "pending", 0]);
  const months = (value) => Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7));
  assert.equal(months(next.dueDate) - months(day(0)), 3);
  assert.equal((await put(`/reminders/${next.id}`, token, { dueDate: "mai" })).status, 400);
});

test("a reminder can only be booked once and its visit updates the device", async () => {
  const [token, technician] = [await register("Một Lần"), await technicianLogin()];
  const { data: device } = await post("/devices", token, { name: "Máy lạnh", room: "Bếp", brand: "LG", health: 70, status: "Cần bảo trì" });
  const { data: reminder } = await post("/reminders", token, { title: "Vệ sinh", dueDate: day(3), deviceId: device.id });
  const body = bookingBody(dayAt(40), { source: "reminder", reminderId: reminder.id, deviceId: device.id });
  const { data: booking } = await post("/bookings", token, body);
  assert.equal((await post("/bookings", token, { ...body, scheduledAt: dayAt(41) })).status, 409);
  assert.equal((await put(`/reminders/${reminder.id}`, token, { status: "done" })).status, 409);
  assert.equal((await remove(`/reminders/${reminder.id}`, token)).status, 409);

  await finish(technician, booking);
  const [saved] = await list("/devices", token);
  assert.deepEqual([saved.health, saved.status], [92, "Hoạt động tốt"]);
  assert.equal(saved.lastService, day(0).split("-").reverse().join("/"));
});

test("devices can be removed together with their open reminders", async () => {
  const [token, other] = [await register("Xóa"), await register("Người Khác")];
  const { data: device } = await post("/devices", token, { name: "Quạt", room: "Bếp", brand: "Asia" });
  await post("/reminders", token, { title: "Lau", dueDate: day(2), deviceId: device.id });
  assert.equal((await remove(`/devices/${device.id}`, other)).status, 404);
  assert.equal((await remove(`/devices/${device.id}`, token)).status, 200);
  assert.deepEqual([await list("/devices", token), await list("/reminders", token)], [[], []]);
});

test("the default address is the one bookings start with", async () => {
  const token = await register("Địa Chỉ");
  assert.deepEqual(await list("/addresses", token), []);
  const { data: home } = await post("/addresses", token, { label: "Nhà", address: "1 Lê Lợi" });
  const { data: office } = await post("/addresses", token, { label: "Công ty", address: "2 Hàm Nghi" });
  assert.deepEqual([home.isDefault, office.isDefault], [true, false]);
  await put(`/addresses/${office.id}`, token, { isDefault: true });
  assert.equal((await list("/profile", token)).address, "2 Hàm Nghi");
  await remove(`/addresses/${office.id}`, token);
  assert.equal((await list("/profile", token)).address, "1 Lê Lợi");
  assert.equal((await post("/addresses", token, { address: " " })).status, 400);
  assert.equal((await put(`/addresses/${home.id}`, await register("Lạ"), { address: "x" })).status, 404);
});

test("only finished visits are reviewed, once", async () => {
  const [token, technician] = [await register("Người Chấm"), await technicianLogin()];
  const { data: booking } = await post("/bookings", token, bookingBody(dayAt(42)));
  const review = (body) => post(`/bookings/${booking.id}/review`, token, body);
  assert.equal((await review({ rating: 5 })).status, 409);
  await pay(token, booking);
  await finish(technician, booking);
  assert.equal((await review({ rating: 9 })).status, 400);
  assert.equal((await review({ rating: 1, comment: "Đến trễ", tags: ["Trễ giờ"] })).status, 201);
  assert.equal((await review({ rating: 5 })).status, 409);
  assert.equal((await tracking(token, booking)).review.rating, 1);
  const [latest] = await list("/reviews?technicianId=TECH-088");
  assert.deepEqual([latest.comment, latest.customerName, latest.userId], ["Đến trễ", "Người Chấm", undefined]);
  assert.equal((await jobOf(technician, booking)).review.rating, 1);

  const { rating, ratingCount } = (await list("/technicians")).find((item) => item.id === "TECH-088");
  assert.ok(Math.abs(rating - (4.9 * 812 + 1) / 813) < 1e-9 && ratingCount === 813);
});

test("customer and technician write to each other about a visit", async () => {
  const [token, technician, other] = [await register("Nhắn Tin"), await technicianLogin(), await technicianLogin("TEC-018")];
  const { data: booking } = await post("/bookings", token, bookingBody(dayAt(43)));
  const path = `/conversations/${booking.id}`;
  assert.equal((await call(path, { token })).status, 404);
  await pay(token, booking);
  assert.equal((await post(path, token, { text: "  " })).status, 400);
  assert.equal((await post(path, token, { text: "Cổng màu xanh" })).status, 201);

  const unread = async (who) => (await list("/conversations", who)).find((item) => item.bookingId === booking.id).unread;
  assert.deepEqual([await unread(technician), await unread(token)], [1, 0]);
  assert.equal((await list("/conversations", technician))[0].bookingId, booking.id);
  assert.equal((await call(path, { token: technician })).data.messages[0].text, "Cổng màu xanh");
  assert.equal(await unread(technician), 0);
  assert.equal((await call(path, { token: other })).status, 404);

  await put("/profile", token, { phone: "0911 000 222" });
  assert.equal((await jobOf(technician, booking)).phone, "0911 000 222");
  assert.equal((await call(path, { token: technician })).data.phone, "0911 000 222");
  await move(technician, await jobOf(technician, booking), "Từ chối");
  assert.equal((await post(path, token, { text: "Sao vậy?" })).status, 409);
});

test("days off close the calendar unless work is already planned", async () => {
  const [token, technician] = [await register("Ngày Nghỉ"), await technicianLogin("TEC-041")];
  const off = (date, value = true) => put("/technician/days-off", technician, { date, off: value });
  const send = (days) => post("/bookings", token, bookingBody(dayAt(days), { domain: "Appliance", technician: "Phạm Gia Hân" }));
  assert.deepEqual((await off(day(60))).data.daysOff, [day(60)]);
  assert.equal((await send(60)).status, 409);
  await off(day(60), false);
  // Not paid yet, but the customer holds the day already.
  assert.equal((await send(60)).status, 201);
  assert.equal((await off(day(60))).status, 409);
  assert.equal((await off(day(-1))).status, 400);
});
