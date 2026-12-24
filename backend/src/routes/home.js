import { completeReminder, createId } from "../booking-jobs.js";
import { refuse } from "../refusal.js";
import { created, get, post, put, remove, text } from "./route.js";

const customer = "customer";
const isDay = (value) => /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
const mine = (list, user) => list.filter((item) => item.userId === user.id);
const own = (list, user, id, message) => mine(list, user).find((item) => item.id === id) || refuse(404, message);

function healthFrom(value, fallback) {
  const health = Number(value ?? fallback);
  return Number.isFinite(health) ? Math.min(Math.max(health, 0), 100) : fallback;
}

function saveDevice(device, body) {
  for (const [key, fallback] of Object.entries({ name: "", type: "Thiết bị khác", room: "", brand: "", status: "Hoạt động tốt", lastService: "Chưa có", warranty: "Chưa cập nhật" })) {
    device[key] = text(body[key]) || device[key] || fallback;
  }
  device.health = healthFrom(body.health, device.health ?? 85);
  if (!device.name || !device.room || !device.brand) refuse(400, "Tên thiết bị, phòng và thương hiệu là bắt buộc");
  return device;
}

function profileOf(db, user) {
  let profile = db.profiles.find((item) => item.id === user.id);
  if (!profile) db.profiles.push((profile = { id: user.id, name: user.name, email: user.email, phone: "", address: "" }));
  return profile;
}

/** The address book; a profile saved before it existed contributes its single address. */
function addressesOf(db, user) {
  const list = mine(db.addresses, user);
  const { address } = profileOf(db, user);
  if (list.length > 0 || !address) return list;
  const first = { id: createId("AD"), userId: user.id, label: "Nhà", address, isDefault: true };
  db.addresses.push(first);
  return [first];
}

/** Bookings start with the default address, which the profile repeats. */
function makeDefault(db, user, chosen) {
  for (const item of mine(db.addresses, user)) item.isDefault = item === chosen;
  profileOf(db, user).address = chosen?.address ?? "";
}

export const homeRoutes = [
  get("/devices", customer, ({ db, user }) => mine(db.devices, user)),
  post("/devices", customer, ({ db, user, body }) => {
    const device = saveDevice({ id: createId("DV"), userId: user.id, createdAt: new Date().toISOString() }, body);
    db.devices.push(device);
    return created(device);
  }),
  put("/devices/:id", customer, ({ db, user, params, body }) => {
    const device = own(db.devices, user, params.id, "Không tìm thấy thiết bị");
    Object.assign(device, saveDevice({ ...device }, body), { updatedAt: new Date().toISOString() });
    for (const reminder of db.reminders) if (reminder.deviceId === device.id) reminder.deviceName = device.name;
    return device;
  }),
  remove("/devices/:id", customer, ({ db, user, params }) => {
    const device = own(db.devices, user, params.id, "Không tìm thấy thiết bị");
    db.devices = db.devices.filter((item) => item !== device);
    db.reminders = db.reminders.filter((item) => item.deviceId !== device.id || item.status === "scheduled");
    db.alerts = db.alerts.filter((item) => item.deviceId !== device.id);
    return { ok: true };
  }),

  get("/alerts", customer, ({ db, user }) => mine(db.alerts, user)),

  get("/reminders", customer, ({ db, user }) => mine(db.reminders, user)),
  post("/reminders", customer, ({ db, user, body }) => {
    const device = db.devices.find((item) => item.id === body.deviceId && item.userId === user.id);
    const now = new Date().toISOString();
    const reminder = {
      id: createId("RM"), userId: user.id, deviceId: device?.id || "", deviceName: device?.name || text(body.deviceName),
      title: text(body.title), type: text(body.type) || "Bảo trì", domain: text(body.domain) || "Appliance", dueDate: text(body.dueDate),
      repeatMonths: Math.min(Math.max(Math.trunc(Number(body.repeatMonths)) || 0, 0), 24), note: text(body.note), status: "pending", createdAt: now, updatedAt: now
    };
    if (!reminder.title || !isDay(reminder.dueDate)) refuse(400, "Tên nhắc việc và ngày thực hiện là bắt buộc");
    db.reminders.push(reminder);
    return created(reminder);
  }),
  put("/reminders/:id", customer, ({ db, user, params, body }) => {
    const reminder = own(db.reminders, user, params.id, "Không tìm thấy nhắc việc");
    if (body.status === "done") {
      if (reminder.status === "scheduled") refuse(409, "Nhắc việc này đã có lịch hẹn và sẽ tự hoàn tất khi làm xong.");
      completeReminder(db, reminder);
    }
    if (body.dueDate !== undefined) {
      if (reminder.status !== "pending" || !isDay(text(body.dueDate))) refuse(400, "Không dời được nhắc việc này");
      reminder.dueDate = text(body.dueDate);
    }
    reminder.updatedAt = new Date().toISOString();
    return reminder;
  }),
  remove("/reminders/:id", customer, ({ db, user, params }) => {
    const reminder = own(db.reminders, user, params.id, "Không tìm thấy nhắc việc");
    if (reminder.status === "scheduled") refuse(409, "Nhắc việc này đã có lịch hẹn. Hãy hủy lịch hẹn trước.");
    db.reminders = db.reminders.filter((item) => item !== reminder);
    return { ok: true };
  }),

  get("/profile", customer, ({ db, user }) => profileOf(db, user)),
  put("/profile", customer, ({ db, user, body }) => {
    const profile = profileOf(db, user);
    Object.assign(profile, { name: text(body.name) || profile.name, phone: text(body.phone, profile.phone), updatedAt: new Date().toISOString() });
    user.name = profile.name;
    if (body.address !== undefined) {
      const address = text(body.address);
      const current = addressesOf(db, user).find((item) => item.isDefault);
      if (current && address) current.address = address;
      profile.address = address || profile.address;
      addressesOf(db, user);
    }
    return profile;
  }),

  get("/addresses", customer, ({ db, user, save }) => {
    const before = db.addresses.length;
    const list = addressesOf(db, user);
    if (db.addresses.length !== before) save();
    return list;
  }),
  post("/addresses", customer, ({ db, user, body }) => {
    const existing = addressesOf(db, user);
    const item = { id: createId("AD"), userId: user.id, label: text(body.label) || "Địa chỉ khác", address: text(body.address), isDefault: false };
    if (!item.address) refuse(400, "Hãy nhập địa chỉ");
    db.addresses.push(item);
    if (existing.length === 0 || body.isDefault) makeDefault(db, user, item);
    return created(item);
  }),
  put("/addresses/:id", customer, ({ db, user, params, body }) => {
    const item = own(db.addresses, user, params.id, "Không tìm thấy địa chỉ");
    const address = text(body.address, item.address);
    if (!address) refuse(400, "Hãy nhập địa chỉ");
    Object.assign(item, { label: text(body.label) || item.label, address });
    if (item.isDefault || body.isDefault) makeDefault(db, user, item);
    return item;
  }),
  remove("/addresses/:id", customer, ({ db, user, params }) => {
    const item = own(db.addresses, user, params.id, "Không tìm thấy địa chỉ");
    db.addresses = db.addresses.filter((other) => other !== item);
    if (item.isDefault) makeDefault(db, user, mine(db.addresses, user)[0]);
    return { ok: true };
  })
];
