import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingBody, dayAt, useApiServer } from "./api-server.js";

const { call, post, put, login, technicianLogin, register, pay, jobOf, move } = useApiServer(4091);
const admin = () => login("admin@homecare.test");

test("only administrators reach the administration", async () => {
  for (const path of ["/admin/bookings", "/admin/payments", "/admin/technicians", "/admin/customers", "/admin/services", "/admin/vouchers"]) {
    assert.equal((await call(path)).status, 401, path);
    for (const token of [await register("Khách"), await technicianLogin()]) assert.equal((await call(path, { token })).status, 403, path);
    const { status, data } = await call(path, { token: await admin() });
    assert.ok(status === 200 && data.length > 0, path);
  }
  assert.equal((await call("/bookings", { token: await admin() })).status, 403);
});

test("a declined visit is handed to someone else by the office", async () => {
  const [token, technician, office] = [await register("Cần Người"), await technicianLogin(), await admin()];
  const { data: booking } = await post("/bookings", token, bookingBody(dayAt(40)));
  await pay(token, booking);
  await move(technician, await jobOf(technician, booking), "Từ chối");
  const moved = await put(`/admin/bookings/${booking.id}/schedule`, office, { scheduledAt: dayAt(40), technician: "Đặng Hoài Nam" });
  assert.deepEqual([moved.status, moved.data.status, moved.data.customer], [200, "Đã thanh toán", "Cần Người"]);
  assert.equal((await jobOf(await technicianLogin("TEC-018"), booking)).status, "Chờ nhận");

  const cancelled = await post(`/admin/bookings/${booking.id}/cancel`, office, { reason: "Khách gọi hủy" });
  assert.deepEqual([cancelled.data.cancelledBy, cancelled.data.payment.status], ["admin", "Đã hoàn tiền"]);
});

test("services change price, pause and grow", async () => {
  const [token, office] = [await register("Khách"), await admin()];
  const services = async () => (await call("/services")).data;
  assert.equal((await put("/admin/services/cleaning-aircon", office, { price: 5 })).status, 400);
  await put("/admin/services/cleaning-aircon", office, { price: 199000 });
  assert.equal((await services()).find((item) => item.id === "cleaning-aircon").price, 199000);

  await put("/admin/services/cleaning-aircon", office, { active: false });
  assert.equal((await services()).some((item) => item.id === "cleaning-aircon"), false);
  assert.equal((await post("/bookings", token, bookingBody(dayAt(41)))).status, 400);
  await put("/admin/services/cleaning-aircon", office, { active: true });

  const body = { domain: "Cleaning", title: "Vệ sinh bể nước", description: "Bể ngầm và bồn mái", price: 400000, minutes: 120 };
  const added = await post("/admin/services", office, body);
  assert.deepEqual([added.status, added.data.id, added.data.duration], [201, "cleaning-ve-sinh-be-nuoc", "120 phút"]);
  assert.equal((await post("/admin/services", office, body)).data.id, "cleaning-ve-sinh-be-nuoc-2");
  assert.equal((await post("/admin/services", office, { ...body, title: "" })).status, 400);
});

test("vouchers are checked when a booking uses them", async () => {
  const [token, office] = [await register("Ưu Đãi"), await admin()];
  const body = { code: "tet2027", title: "Tết", discount: 25000, domain: "Cleaning", expiresAt: dayAt(30).slice(0, 10) };
  assert.equal((await post("/admin/vouchers", office, { ...body, code: "có dấu" })).status, 400);
  assert.equal((await post("/admin/vouchers", office, body)).data.code, "TET2027");
  assert.equal((await post("/admin/vouchers", office, body)).status, 409);

  const use = (voucher, day, extra) => post("/bookings", token, bookingBody(dayAt(day), { voucher, ...extra }));
  assert.equal((await use("tet2027", 42)).status, 201);
  assert.equal((await use("TET2027", 43, { domain: "Repair" })).status, 400);
  assert.equal((await use("KHONGCO", 44)).status, 400);
  assert.equal((await call("/admin/vouchers", { token: office })).data.find((item) => item.code === "TET2027").used, 1);
  await put("/admin/vouchers/TET2027", office, { active: false });
  assert.equal((await use("TET2027", 45)).status, 400);
  assert.equal((await call("/booking-options")).data.vouchers.some((item) => item.code === "TET2027"), false);
});

test("a technician who stops taking work is no longer offered", async () => {
  const [token, office] = [await register("Khách"), await admin()];
  await put("/admin/technicians/TEC-027", office, { active: false });
  assert.equal((await call("/technicians")).data.some((item) => item.id === "TEC-027"), false);
  const refused = await post("/bookings", token, bookingBody(dayAt(46), { domain: "Repair", technician: "Lê Hoàng An" }));
  assert.equal(refused.status, 409);
  await put("/admin/technicians/TEC-027", office, { active: true });
});
