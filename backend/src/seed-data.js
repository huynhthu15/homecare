import { services } from "./services-data.js";

/** What HomeCare sells and how it charges; the same for every database. */
export const catalogue = {
  paymentGateways: [
    {
      id: "vnpay",
      name: "VNPay",
      detail: "QR Pay, thẻ ATM nội địa và tài khoản ngân hàng",
      settlement: "Tiền về sau 1 ngày làm việc",
      successRate: "99.2%",
      fee: 0,
      referencePrefix: "VNPAY",
      authTitle: "Xác thực thanh toán VNPay",
      authHint: "Nhập mã OTP gồm 6 chữ số được gửi từ VNPay Sandbox."
    },
    {
      id: "momo",
      name: "MoMo",
      detail: "Ví điện tử, số điện thoại và xác thực OTP",
      settlement: "Xác nhận gần như tức thì",
      successRate: "98.8%",
      fee: 2500,
      referencePrefix: "MOMO",
      authTitle: "Xác thực ví MoMo",
      authHint: "Xác nhận giao dịch bằng mã OTP trong ứng dụng MoMo Sandbox."
    },
    {
      id: "napas",
      name: "NAPAS",
      detail: "Cổng thẻ nội địa và xác thực 3D Secure",
      settlement: "Xác nhận trong ngày",
      successRate: "99.0%",
      fee: 1500,
      referencePrefix: "NAPAS",
      authTitle: "Xác thực thẻ NAPAS",
      authHint: "Nhập mã 3D Secure được gửi tới chủ thẻ."
    },
    {
      id: "cash",
      name: "Tiền mặt",
      detail: "Thanh toán trực tiếp cho kỹ thuật viên sau khi hoàn tất dịch vụ",
      settlement: "Kỹ thuật viên xác nhận",
      successRate: "Tại nhà",
      fee: 0,
      referencePrefix: "CASH",
      authTitle: "Xác nhận thanh toán tiền mặt",
      authHint: "Xác nhận khách hàng sẽ thanh toán tiền mặt cho kỹ thuật viên.",
      cash: true
    }
  ],
  bookingOptions: {
    cleaningTimeSlots: ["08:00", "10:00", "13:30", "15:30", "18:00"],
    bookingTimeSlots: ["08:00", "09:30", "13:00", "15:30", "18:00"],
    cleaningPlatformFee: 12000,
    bookingPlatformFee: 15000,
    paymentProtectionRate: 0.015,
    addOns: [
      { id: "odorless", label: "Dùng dung dịch không mùi", price: 20000 },
      { id: "warranty", label: "Bảo hành mở rộng 14 ngày", price: 45000 },
      { id: "haul-away", label: "Dọn và mang rác đi", price: 30000 }
    ]
  },
  profileOptions: {
    notificationOptions: [
      "Nhắc lịch trước khi kỹ thuật viên đến",
      "Báo giá sau khi kiểm tra",
      "Cảnh báo đến hạn bảo trì vật dụng"
    ]
  },
  repairOptions: {
    urgencyLevels: [
      { id: "normal", label: "Tiêu chuẩn", fee: 0, eta: "Trong ngày" },
      { id: "priority", label: "Ưu tiên", fee: 65000, eta: "2 giờ", minutes: 120 },
      { id: "emergency", label: "Khẩn cấp", fee: 140000, eta: "60 phút", minutes: 60 }
    ],
    timeSlots: ["08:30", "10:30", "13:00", "15:00", "18:30"],
    rooms: ["Phòng khách", "Bếp", "Nhà tắm", "Phòng ngủ", "Ban công", "Sân thượng"],
    diagnosticFee: 45000,
    warrantyRate: 0.08,
    warrantyDurationDays: 14
  },
  services
};
