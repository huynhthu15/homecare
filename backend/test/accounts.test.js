import assert from "node:assert/strict";
import { test } from "node:test";
import { useApiServer } from "./api-server.js";

const { call, post, put, login, technicianLogin, register } = useApiServer(4096);
const fakeToken = (payload) => Buffer.from(JSON.stringify(payload)).toString("base64url");

test("customer data needs a valid customer session", async () => {
  const technician = await technicianLogin();
  const unknown = fakeToken({ userId: "gone", email: "gone@example.com" });
  for (const path of ["/bookings", "/payments", "/devices", "/reminders", "/alerts", "/addresses", "/profile", "/payment-methods"]) {
    for (const token of [undefined, "not-a-token", unknown]) {
      assert.equal((await call(path, { token })).status, 401, path);
    }
    assert.equal((await call(path, { token: technician })).status, 403, path);
  }
  assert.equal((await post("/bookings", undefined, {})).status, 401);
  assert.equal((await call("/technician/jobs", { token: await login("linh.tran@example.com") })).status, 403);
});

test("the catalogue is public", async () => {
  for (const path of ["/health", "/services", "/booking-options", "/repair-options", "/technicians", "/payment-gateways"]) {
    assert.equal((await call(path)).status, 200, path);
  }
  const repairs = (await call("/services?domain=Repair")).data;
  assert.ok(repairs.length > 0 && repairs.every((item) => item.domain === "Repair"));
});

test("registration validates input and starts with an empty account", async () => {
  const body = { name: "Lê Mới", email: "Moi@Example.com ", password: "123456" };
  assert.equal((await post("/auth/register", undefined, { ...body, password: "123" })).status, 400);
  assert.equal((await post("/auth/register", undefined, { ...body, name: "  " })).status, 400);
  const created = await post("/auth/register", undefined, body);
  assert.equal(created.status, 201);
  assert.equal(created.data.user.email, "moi@example.com");
  assert.equal(created.data.user.passwordHash, undefined);
  assert.equal((await post("/auth/register", undefined, { ...body, email: "MOI@example.com" })).status, 409);

  for (const path of ["/bookings", "/payments", "/devices", "/reminders"]) {
    assert.deepEqual((await call(path, { token: created.data.token })).data, [], path);
  }
  assert.equal((await call("/auth/me", { token: created.data.token })).data.user.name, "Lê Mới");
});

test("wrong credentials are refused without saying which part was wrong", async () => {
  const wrongPassword = await post("/auth/login", undefined, { email: "linh.tran@example.com", password: "sai" });
  const wrongEmail = await post("/auth/login", undefined, { email: "khong@example.com", password: "123456" });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongPassword, wrongEmail);
  assert.equal((await post("/technician/login", undefined, { code: "TECH-088", password: "sai" })).status, 401);
  assert.equal((await post("/technician/login", undefined, { code: " tech-088 ", password: "123456" })).status, 200);
});

test("the address is saved and the phone number can be cleared", async () => {
  const token = await register("Hồ Sơ");
  await put("/profile", token, { address: "1 Lê Lợi", phone: "0909" });
  assert.equal((await call("/profile", { token })).data.address, "1 Lê Lợi");
  await put("/profile", token, { phone: "", name: "   " });
  const profile = (await call("/profile", { token })).data;
  assert.deepEqual([profile.phone, profile.address, profile.name], ["", "1 Lê Lợi", "Hồ Sơ"]);
});

test("saved payment accounts belong to one customer and start empty", async () => {
  const [first, second] = [await register("Một"), await register("Hai")];
  assert.deepEqual((await call("/payment-methods", { token: first })).data, []);
  await put("/payment-methods/napas", first, { accountValue: "**** 1111" });
  assert.deepEqual((await call("/payment-methods", { token: first })).data.map((item) => [item.id, item.accountValue]), [["napas", "**** 1111"]]);
  assert.deepEqual((await call("/payment-methods", { token: second })).data, []);
  await put("/payment-methods/napas", first, { accountValue: "" });
  assert.deepEqual((await call("/payment-methods", { token: first })).data, []);
  assert.equal((await put("/payment-methods/cash", first, { accountValue: "x" })).status, 404);
});

test("a changed name and password are used at the next sign-in", async () => {
  const email = "doi-ten@example.com";
  const { token } = (await post("/auth/register", undefined, { name: "Tên Cũ", email, password: "123456" })).data;
  await put("/profile", token, { name: "Tên Mới" });
  assert.equal((await post("/auth/login", undefined, { email, password: "123456" })).data.user.name, "Tên Mới");

  assert.equal((await put("/auth/password", token, { current: "sai", next: "matkhaumoi" })).status, 400);
  assert.equal((await put("/auth/password", token, { current: "123456", next: "123" })).status, 400);
  assert.equal((await put("/auth/password", token, { current: "123456", next: "matkhaumoi" })).status, 200);
  assert.equal((await post("/auth/login", undefined, { email, password: "123456" })).status, 401);
  assert.equal((await post("/auth/login", undefined, { email, password: "matkhaumoi" })).status, 200);
});
