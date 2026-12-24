import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingBody, dayAt, useApiServer } from "./api-server.js";

const { call, post, put, register } = useApiServer(4095);

test("malformed bodies are the sender's mistake, not a server failure", async () => {
  for (const body of ["null", "[]", "3", "{sai"]) {
    assert.equal((await post("/auth/login", undefined, body)).status, 400, body);
  }
  assert.equal((await call("/khong-co", { token: await register("A") })).status, 404);
});

test("long Vietnamese text survives being sent in several chunks", async () => {
  const token = await register("Dài");
  const name = "ế".repeat(400_000);
  const { data } = await post("/devices", token, { name, room: "Bếp", brand: "LG" });
  assert.ok(data.name === name);
});

test("bookings need a service, an address, a future time and a sensible price", async () => {
  const token = await register("Đặt Lịch");
  const send = async (scheduledAt, extra) => (await post("/bookings", token, bookingBody(scheduledAt, extra))).status;
  assert.equal(await send("2020-01-01T02:00:00.000Z"), 400);
  assert.equal(await send(dayAt(30), { amount: -1 }), 400);
  assert.equal(await send(dayAt(30), { amount: "abc" }), 400);
  assert.equal(await send(dayAt(30), { address: " " }), 400);
  assert.equal(await send(dayAt(30), { service: "" }), 400);
  assert.equal(await send(dayAt(400)), 400);
  assert.equal(await send("hôm nào đó"), 400);
  assert.equal(await send(dayAt(30), { technician: "Không Có" }), 400);
  assert.deepEqual((await call("/bookings", { token })).data, []);
});

test("devices are validated, updated and private", async () => {
  const [owner, other] = [await register("Chủ"), await register("Khác")];
  assert.equal((await post("/devices", owner, { name: "Quạt", room: "" })).status, 400);
  const { data: device } = await post("/devices", owner, { name: "Quạt", room: "Bếp", brand: "LG", health: 0 });
  assert.equal(device.health, 0);
  assert.equal((await post("/devices", owner, { name: "Tivi", room: "Bếp", brand: "LG", health: "?" })).data.health, 85);

  assert.equal((await put(`/devices/${device.id}`, other, { name: "Chiếm" })).status, 404);
  assert.equal((await put(`/devices/${device.id}`, owner, { room: "Sân", health: 150 })).data.health, 100);
  assert.deepEqual((await call("/devices", { token: other })).data, []);
});

test("reminders are validated, completed and private", async () => {
  const [owner, other] = [await register("Chủ"), await register("Khác")];
  assert.equal((await post("/reminders", owner, { title: "Lau" })).status, 400);
  const { data: reminder } = await post("/reminders", owner, { title: "Lau", dueDate: "2030-01-01" });
  assert.equal((await put(`/reminders/${reminder.id}`, other, { status: "done" })).status, 404);
  const done = (await put(`/reminders/${reminder.id}`, owner, { status: "done" })).data;
  assert.equal(done.status, "done");
  assert.ok(done.completedAt);
});
