import { catalogue } from "./seed-data.js";
import { admin, customers, technicians } from "./sample-people.js";
import { addVisit, at } from "./sample-visits.js";
import { addPastVisits } from "./sample-history.js";

const MINUTE = 60_000;
const HALF_HOUR = 30 * MINUTE;

const AIRCON_NOTE = "Đã rửa dàn lạnh và lưới lọc, máy chạy êm. Nên vệ sinh lại sau 3 tháng.";
const WATER_NOTE = "Đã thay ron và siết lại ống nối. Không còn rò sau 15 phút chạy thử.";
const LOCK_NOTE = "Đã chỉnh bản lề và thay ruột khóa. Chìa mới gồm 3 chiếc.";

/**
 * Sample data dated around `now`, so the app always opens on a home with something going on:
 * a visit under way, one waiting for payment, one that needs another technician, and a year of history.
 */
export function createSampleData(now = new Date()) {
  const time = now.getTime();
  const iso = (value) => new Date(value).toISOString();
  const today = (days) => iso(time + days * 24 * 60 * MINUTE + 7 * 60 * MINUTE).slice(0, 10);
  const people = [...customers, admin];

  const db = {
    ...structuredClone(catalogue),
    users: people.map(({ id, name, email, role = "customer", passwordHash }) => ({ id, name, email, role, passwordHash, createdAt: iso(at(now, -365, "09:00")) })),
    profiles: people.map(({ id, name, email, phone = "", address = "" }) => ({ id, name, email, phone, address, updatedAt: iso(time) })),
    technicians: structuredClone(technicians),
    bookings: [], payments: [], technicianJobs: [], technicianReports: [], reviews: []
  };

  addPastVisits(db, now);

  // Nguyễn Minh Khang: a technician is on the way, a repair waits for payment.
  addVisit(db, { number: 23101, customer: 1, service: "cleaning-aircon", technician: "TEC-018", gateway: "vnpay", scheduled: at(now, -157, "10:00"), reached: "Hoàn thành", photo: "aircon", report: AIRCON_NOTE, review: [5, "Làm kỹ, dọn sạch chỗ nước đọng."] });
  addVisit(db, { number: 23102, customer: 1, service: "repair-electric", technician: "TEC-027", gateway: "momo", scheduled: at(now, -126, "10:30"), reached: "Hoàn thành" });
  addVisit(db, { number: 23103, customer: 1, service: "appliance-fridge", technician: "TEC-041", gateway: "momo", scheduled: at(now, -95, "09:30"), reached: "Hoàn thành", review: [4, "Tư vấn kỹ, đến trễ 10 phút."] });
  addVisit(db, { number: 23104, customer: 1, service: "cleaning-kitchen", technician: "TECH-088", gateway: "momo", scheduled: at(now, -64, "13:30"), reached: "Hoàn thành", review: [5, "Bếp sạch như mới."] });
  addVisit(db, { number: 23105, customer: 1, service: "repair-washer", technician: "TECH-088", gateway: "napas", scheduled: at(now, -36, "15:00"), reached: "Hoàn thành", review: [5, "Tìm đúng lỗi, giải thích dễ hiểu."] });
  addVisit(db, { number: 23106, customer: 1, service: "cleaning-aircon", technician: "TECH-088", gateway: "momo", scheduled: at(now, -16, "10:00"), addOns: ["odorless"], reached: "Hoàn thành", photo: "aircon", report: AIRCON_NOTE, review: [5, "Máy mát hơn hẳn, đến đúng giờ."] });
  addVisit(db, { number: 23107, customer: 1, service: "repair-water", technician: "TEC-027", gateway: "cash", scheduled: at(now, -5, "15:00"), reached: "Hoàn thành", photo: "tap", report: WATER_NOTE });
  const arrival = Math.ceil((time + 10 * MINUTE) / HALF_HOUR) * HALF_HOUR;
  addVisit(db, { number: 24061, customer: 1, service: "cleaning-aircon", technician: "TECH-088", gateway: "momo", scheduled: arrival, created: time - 180 * MINUTE, latest: time - 12 * MINUTE, addOns: ["odorless"], reached: "Đang di chuyển", note: "Gọi trước 10 phút khi đến nơi." });
  addVisit(db, { number: 24062, customer: 1, service: "repair-electric", technician: "TECH-088", scheduled: at(now, 3, "10:30"), created: time - 60 * MINUTE, note: "Phòng bếp - Ổ cắm bị lỏng." });

  // Trần Hà Linh: one visit confirmed, one declined, one cancelled.
  addVisit(db, { number: 24040, customer: 2, service: "cleaning-bathroom", technician: "TEC-018", gateway: "vnpay", scheduled: at(now, -18, "10:00"), created: at(now, -21, "20:15"), cancelled: "Đổi kế hoạch, không có nhà" });
  addVisit(db, { number: 24051, customer: 2, service: "repair-lock-door", technician: "TEC-027", gateway: "vnpay", scheduled: at(now, -3, "10:30"), reached: "Hoàn thành", photo: "lock", report: LOCK_NOTE });
  addVisit(db, { number: 24071, customer: 2, service: "appliance-fridge", technician: "TEC-041", gateway: "vnpay", scheduled: at(now, 2, "15:30"), created: time - 26 * 60 * MINUTE, reached: "Đã nhận", note: "Tủ lạnh kêu to vào ban đêm." });
  addVisit(db, { number: 24072, customer: 2, service: "cleaning-kitchen", technician: "TEC-018", gateway: "momo", scheduled: at(now, 4, "10:00"), created: time - 20 * 60 * MINUTE, reached: "Từ chối" });

  // Other customers keep the technicians busy.
  addVisit(db, { number: 24081, customer: 5, service: "cleaning-bathroom", technician: "TEC-018", gateway: "vnpay", scheduled: Math.floor((time - 40 * MINUTE) / HALF_HOUR) * HALF_HOUR, created: time - 22 * 60 * MINUTE, latest: time - 5 * MINUTE, reached: "Đang thực hiện" });
  addVisit(db, { number: 24082, customer: 3, service: "repair-washer", technician: "TECH-088", gateway: "vnpay", scheduled: at(now, 1, "08:30"), created: time - 30 * 60 * MINUTE, reached: "Đã nhận", note: "Máy báo lỗi E2, khách có mặt từ 8 giờ." });
  addVisit(db, { number: 24083, customer: 4, service: "cleaning-sofa", technician: "TECH-088", gateway: "cash", scheduled: at(now, 1, "15:30"), created: time - 9 * 60 * MINUTE, note: "Sofa vải màu xám, có vết cà phê." });
  addVisit(db, { number: 24084, customer: 5, service: "cleaning-kitchen", technician: "TECH-088", gateway: "napas", scheduled: at(now, 2, "10:00"), created: time - 5 * 60 * MINUTE, addOns: ["haul-away"], note: "Cần vệ sinh máy hút mùi và mặt đá." });
  addVisit(db, { number: 24085, customer: 6, service: "repair-electric", technician: "TEC-027", gateway: "momo", scheduled: at(now, 1, "10:30"), created: time - 28 * 60 * MINUTE, reached: "Đã nhận" });
  addVisit(db, { number: 24086, customer: 6, service: "repair-aircon", technician: "TEC-041", scheduled: at(now, -2, "13:00"), created: at(now, -4, "19:00") });

  return { ...db, ...homes({ time, iso, today }) };
}

/** What customers keep in the app besides visits. */
function homes({ time, iso, today }) {
  const device = (id, user, name, type, brand, room, status, health, lastService, warranty) => ({
    id, userId: `USR-SAMPLE-00${user}`, name, type, brand, room, status, health, lastService, warranty, createdAt: iso(time)
  });
  const reminder = (id, user, deviceId, deviceName, title, type, domain, days, repeatMonths, note, extra = {}) => ({
    id, userId: `USR-SAMPLE-00${user}`, deviceId, deviceName, title, type, domain, dueDate: today(days), repeatMonths, note, status: "pending",
    createdAt: iso(time), updatedAt: iso(time), ...extra
  });
  const message = (id, booking, technicianId, from, text, minutesAgo, read = true) => ({
    id, bookingId: booking, technicianId, from, text, createdAt: iso(time - minutesAgo * MINUTE), ...(read && { readAt: iso(time - minutesAgo * MINUTE + MINUTE) })
  });
  const slash = (days) => today(days).split("-").reverse().join("/");

  return {
    devices: [
      device("DV-001", 1, "Máy lạnh phòng khách", "Máy lạnh", "Daikin", "Phòng khách", "Hoạt động tốt", 92, slash(-16), "Còn đến 2028"),
      device("DV-002", 1, "Máy giặt LG", "Máy giặt", "LG", "Ban công", "Cần bảo trì", 68, slash(-36), "Hết hạn"),
      device("DV-003", 1, "Tủ lạnh Samsung", "Tủ lạnh", "Samsung", "Bếp", "Lỗi cảm biến", 44, slash(-95), "Còn đến 2027"),
      device("DV-LINH-001", 2, "Máy lạnh phòng ngủ", "Máy lạnh", "Panasonic", "Phòng ngủ", "Cần vệ sinh", 61, slash(-104), "Còn đến 2027"),
      device("DV-LINH-002", 2, "Tủ lạnh Panasonic", "Tủ lạnh", "Panasonic", "Bếp", "Hoạt động ổn định", 88, "Chưa có", "Còn đến 2029"),
      device("DV-LINH-003", 2, "Máy lọc nước Karofi", "Máy lọc nước", "Karofi", "Bếp", "Sắp thay lõi", 72, slash(-170), "Hết hạn")
    ],
    reminders: [
      reminder("RM-000", 1, "DV-001", "Máy lạnh phòng khách", "Vệ sinh lưới lọc máy lạnh", "Vệ sinh định kỳ", "Cleaning", -16, 3, "", { status: "done", completedAt: iso(time - 16 * 24 * 60 * MINUTE) }),
      reminder("RM-001", 1, "DV-001", "Máy lạnh phòng khách", "Vệ sinh lưới lọc máy lạnh", "Vệ sinh định kỳ", "Cleaning", 74, 3, "Ba tháng một lần để máy chạy êm."),
      reminder("RM-002", 1, "DV-002", "Máy giặt LG", "Kiểm tra ống xả máy giặt", "Kiểm tra kỹ thuật", "Repair", -2, 0, "Ống xả có dấu hiệu thoát nước chậm."),
      reminder("RM-003", 1, "DV-003", "Tủ lạnh Samsung", "Bảo trì tủ lạnh định kỳ", "Bảo trì", "Appliance", 5, 6, "Vệ sinh ron cửa và khay nước."),
      reminder("RM-LINH-001", 2, "DV-LINH-001", "Máy lạnh phòng ngủ", "Vệ sinh máy lạnh phòng ngủ", "Vệ sinh định kỳ", "Cleaning", 2, 3, "Hiệu suất lạnh giảm trong tuần gần đây."),
      reminder("RM-LINH-002", 2, "DV-LINH-003", "Máy lọc nước Karofi", "Thay lõi lọc nước", "Bảo trì", "Appliance", 9, 6, "Chu kỳ thay lõi sắp đến hạn.")
    ],
    alerts: [
      { id: "AL-002", userId: "USR-SAMPLE-001", deviceId: "DV-003", title: "Tủ lạnh tiêu thụ điện cao", desc: "Tăng 25% so với tháng trước", level: "Theo dõi" },
      { id: "AL-LINH-001", userId: "USR-SAMPLE-002", deviceId: "DV-LINH-001", title: "Máy lạnh phòng ngủ làm lạnh yếu", desc: "Hiệu suất giảm trong 7 ngày gần đây", level: "Ưu tiên" }
    ],
    addresses: [
      ...customers.map(({ id, address }, index) => ({ id: `AD-00${index + 1}`, userId: id, label: "Nhà", address, isDefault: true })),
      { id: "AD-101", userId: "USR-SAMPLE-001", label: "Nhà ba mẹ", address: "102 Nguyễn Trãi, Quận 5, TP.HCM", isDefault: false }
    ],
    paymentMethods: [
      { id: "momo", userId: "USR-SAMPLE-001", accountValue: "0909 123 456", updatedAt: iso(time) },
      { id: "napas", userId: "USR-SAMPLE-001", accountValue: "**** 2486", updatedAt: iso(time - MINUTE) }
    ],
    vouchers: [
      { code: "HOMECARE10", title: "Giảm 30.000 đ mọi dịch vụ", description: "Dùng cho mọi lịch hẹn.", discount: 30000, minAmount: 0, domain: "", expiresAt: today(60), active: true },
      { code: "VESINH50", title: "Giảm 50.000 đ vệ sinh nhà cửa", description: "Cho dịch vụ vệ sinh từ 350.000 đ.", discount: 50000, minAmount: 350000, domain: "Cleaning", expiresAt: today(24), active: true },
      { code: "SUANHANH", title: "Giảm 40.000 đ sửa chữa", description: "Cho lịch sửa chữa từ 300.000 đ.", discount: 40000, minAmount: 300000, domain: "Repair", expiresAt: today(10), active: true }
    ],
    messages: [
      message("MS-001", "BK-24061", "TECH-088", "customer", "Anh gọi trước khi đến giúp em nhé, chuông cửa đang hỏng.", 95),
      message("MS-002", "BK-24061", "TECH-088", "technician", "Dạ được, tôi sẽ gọi trước 10 phút.", 90),
      message("MS-003", "BK-24061", "TECH-088", "technician", "Tôi vừa xuất phát, khoảng 20 phút nữa tới.", 11, false),
      message("MS-004", "BK-24071", "TEC-041", "technician", "Chị cho hỏi tủ lạnh dùng được mấy năm rồi ạ?", 300, false),
      message("MS-005", "BK-24082", "TECH-088", "customer", "Máy giặt đặt ở tầng 2, anh mang theo dụng cụ nhỏ gọn giúp em.", 140, false)
    ],
    technicianLocations: [
      { id: "LOC-SAMPLE", technicianId: "TECH-088", jobId: "HC-24061", lat: 10.7412, lng: 106.7035, accuracy: "12 m", createdAt: iso(time - MINUTE) }
    ]
  };
}
