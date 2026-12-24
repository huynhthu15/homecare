/** Sample accounts; every password is 123456. */
const customer = (number, name, email, phone, address, passwordHash) => ({
  id: `USR-SAMPLE-00${number}`, name, email, phone, address, passwordHash: `sample-customer-0${number}:${passwordHash}`
});

export const customers = [
  customer(1, "Nguyễn Minh Khang", "khang.nguyen@example.com", "0908 245 688", "12 Nguyễn Văn Linh, Quận 7, TP.HCM",
    "cc22cdbf91e885578a0275bbd354b2546657c118adbf1ca8f991ff052da3a2ba"),
  customer(2, "Trần Hà Linh", "linh.tran@example.com", "0912 334 556", "45 Lê Văn Sỹ, Quận 3, TP.HCM",
    "bfc566d135a4c7d5042332dd9cd26f757c7c1b65944dfa0a02b7df3bd5e98754"),
  customer(3, "Trần Thu Hà", "ha.tran@example.com", "0903 112 224", "88 Hoàng Diệu, Quận 4, TP.HCM",
    "1662e6cfd955c93a6777daff709b30394a61093c0e51122182e84917a5876712"),
  customer(4, "Lê Bảo An", "an.le@example.com", "0988 661 552", "21 Mai Chí Thọ, TP Thủ Đức, TP.HCM",
    "d2740b761724f5336ed8664b8515481c789acc6edc2037b6bb76c69dff057f34"),
  customer(5, "Hoàng Ngọc Mai", "mai.hoang@example.com", "0937 888 120", "5 Nguyễn Thị Thập, Quận 7, TP.HCM",
    "2b3324270423a50fd409a61d65664d3b2b6d192130c59a635accd53d53538c2b"),
  customer(6, "Vũ Đức Long", "long.vu@example.com", "0900 000 106", "210 Phan Xích Long, Phú Nhuận, TP.HCM",
    "c7d4ae4a20e89e29d1eb7283d8146528c3b8e9c5d8d9a4f3de9021c8fb5122e0")
];

export const admin = {
  id: "USR-SAMPLE-ADMIN", name: "HomeCare Admin", email: "admin@homecare.test", role: "admin",
  passwordHash: "sample-admin-01:c466e7f17015133b26de9b5131ce76f4e5f2b32b6c665ec59ca1811cc3571beb"
};

const technician = (code, name, role, details) => ({ id: code, code, name, role, password: "123456", active: true, daysOff: [], ...details });

export const technicians = [
  technician("TECH-088", "Phạm Quốc Việt", "Kỹ thuật viên điện lạnh và vệ sinh", {
    phone: "0908 234 567", email: "viet.technician@homecare.vn", area: "Quận 4, Quận 7, TP Thủ Đức", experience: "5 năm kinh nghiệm",
    specialty: "Điện lạnh, vệ sinh và thiết bị gia dụng", domains: ["Cleaning", "Repair", "Appliance"],
    distance: "2,1 km", completedJobs: 1284, rating: 4.9, ratingCount: 812,
    certificates: ["An toàn điện dân dụng", "Vệ sinh HVAC", "Sửa chữa thiết bị gia dụng"]
  }),
  technician("TEC-018", "Đặng Hoài Nam", "Kỹ thuật viên vệ sinh", {
    phone: "0900 000 018", email: "nam.technician@homecare.vn", area: "Quận 1, Quận 3, Phú Nhuận", experience: "3 năm kinh nghiệm",
    specialty: "Vệ sinh nhà cửa và máy lạnh", domains: ["Cleaning", "Appliance"],
    distance: "2,4 km", completedJobs: 218, rating: 4.9, ratingCount: 164,
    certificates: ["Vệ sinh HVAC", "An toàn hóa chất tẩy rửa"]
  }),
  technician("TEC-027", "Lê Hoàng An", "Kỹ thuật viên điện nước", {
    phone: "0900 000 027", email: "an.technician@homecare.vn", area: "Quận 7, Quận 8, Nhà Bè", experience: "4 năm kinh nghiệm",
    specialty: "Điện nước dân dụng, khóa cửa", domains: ["Repair"],
    distance: "3,1 km", completedJobs: 184, rating: 4.8, ratingCount: 139,
    certificates: ["An toàn điện dân dụng", "Hàn cắt cơ bản"]
  }),
  technician("TEC-041", "Phạm Gia Hân", "Kỹ thuật viên thiết bị gia dụng", {
    phone: "0900 000 041", email: "han.technician@homecare.vn", area: "Quận 3, Quận 10, Tân Bình", experience: "3 năm kinh nghiệm",
    specialty: "Tủ lạnh, máy giặt, máy lọc nước", domains: ["Appliance", "Repair"],
    distance: "4,6 km", completedJobs: 156, rating: 4.7, ratingCount: 118,
    certificates: ["Sửa chữa thiết bị gia dụng", "Nạp gas an toàn"]
  })
];
