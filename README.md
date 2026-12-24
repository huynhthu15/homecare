# HomeCare

Ứng dụng web đặt dịch vụ chăm sóc nhà cửa: khách đặt lịch vệ sinh, sửa chữa, bảo trì và theo dõi kỹ thuật viên; kỹ thuật viên làm việc trên điện thoại; quản trị viên điều phối. Đồ án môn SE347, Công nghệ Web và ứng dụng.

![Khách theo dõi lịch hẹn trong khi kỹ thuật viên làm việc](docs/images/visit.gif)

[Xem video demo](docs/homecare-demo.mp4)

| Trang chủ | Giao diện tối |
| --- | --- |
| ![Trang chủ với việc đang diễn ra, thiết bị và chi tiêu](docs/images/home.png) | ![Trang chủ ở giao diện tối](docs/images/home-dark.png) |

![Theo dõi lịch hẹn, có kỹ thuật viên trên bản đồ](docs/images/tracking.png)

![Bốn màn hình điện thoại](docs/images/phones.png)

## Chạy thử nhanh, không cần server

```bash
npm install
npm run demo      # http://127.0.0.1:3020
```

Chọn vai ở trang đăng nhập và đổi vai bằng thanh trên cùng để xem cùng một lịch hẹn từ nhiều phía. Code API chạy ngay trong trình duyệt và giữ dữ liệu ở đó; bấm "Làm mới dữ liệu" để về ban đầu.

## Chạy đầy đủ với API

Cần Node.js 20.19 trở lên hoặc 22.12 trở lên.

```bash
npm install
npm run dev:api   # API tại http://localhost:4000
npm run dev       # cửa sổ thứ hai: ứng dụng tại http://127.0.0.1:3020
```

Lần chạy đầu, API tự tạo dữ liệu mẫu quanh ngày hôm nay trong `backend/data/homecare.json`. Muốn tạo lại: dừng API, chạy `npm run reset-data` rồi mở lại.

| Biến môi trường | Dùng cho | Mặc định |
| --- | --- | --- |
| `VITE_API_URL` | Frontend | `http://localhost:4000` |
| `PORT` | API | `4000` |
| `DB_PATH` | API | `backend/data/homecare.json` |

## Tài khoản mẫu

Mật khẩu chung: `123456`.

| Vai trò | Tài khoản | Có sẵn |
| --- | --- | --- |
| Khách hàng | `khang.nguyen@example.com` | Kỹ thuật viên đang trên đường tới, một lịch chờ thanh toán |
| Khách hàng | `linh.tran@example.com` | Một lịch bị kỹ thuật viên từ chối |
| Kỹ thuật viên | `TECH-088` | Đang trên đường tới nhà khách |
| Kỹ thuật viên | `TEC-018`, `TEC-027`, `TEC-041` | Việc đã nhận và lịch sử |
| Quản trị | `admin@homecare.test` | Lịch hẹn cần xử lý, doanh thu |

## Tính năng

**Ai cũng xem được:** trang giới thiệu, danh mục dịch vụ có tìm và lọc, chi tiết giá, hồ sơ và đánh giá kỹ thuật viên, trợ giúp.

**Khách hàng**

- Đặt lịch bốn bước, giá hiện suốt quá trình, giữ bản nháp khi tải lại, mức khẩn cấp, mã ưu đãi, nhiều địa chỉ.
- Theo dõi tiến độ và vị trí kỹ thuật viên, nhắn tin, xem ảnh trước và sau.
- Đổi lịch, đổi kỹ thuật viên, hủy và hoàn tiền, đánh giá, yêu cầu bảo hành.
- Thiết bị, kế hoạch bảo trì lặp lại, lịch tháng.
- Thanh toán, biên nhận in được, thống kê chi tiêu, xuất CSV.
- Thông báo, tìm nhanh bằng Ctrl+K không cần gõ dấu, giao diện sáng và tối.

**Kỹ thuật viên:** việc hôm nay với một nút cho bước tiếp theo, chỉ đường, gọi và nhắn khách, chia sẻ vị trí, checklist, báo cáo ảnh, lịch và ngày nghỉ, thu nhập.

**Quản trị:** tổng quan, việc cần xử lý, giao việc cho người khác, khách hàng, kỹ thuật viên, dịch vụ, mã ưu đãi.

## Cấu trúc

```text
src/
  app/          Định tuyến, phân quyền, khung giao diện, thông báo, tìm nhanh
  lib/          Gọi API, phiên đăng nhập, quy tắc giá, trạng thái, lịch
  components/   Thành phần giao diện dùng chung
  features/     public, auth, home, booking-wizard, bookings, messages, notifications,
                devices, payments, profile, technician, admin
  demo/         API chạy trong trình duyệt cho bản demo
backend/
  src/          routes/ (endpoint theo nhóm), quy tắc lịch hẹn, dữ liệu mẫu, server HTTP
  test/         Kiểm thử API
e2e/            Kiểm thử trên trình duyệt bằng Playwright
```

## Kiểm tra

```bash
npm run typecheck
npm run lint
npm test            # kiểm thử đơn vị
npm run test:api    # kiểm thử API
npm run test:e2e    # trên trình duyệt; lần đầu chạy `npx playwright install chromium`
npm run build
```

Kiểm thử API và trình duyệt dùng dữ liệu tạm, không đụng dữ liệu của bạn.

## Đưa bản demo lên mạng

`npm run build:demo` tạo trang tĩnh trong `dist/`. `vercel.json` có sẵn cấu hình, nên chỉ cần `npx vercel` tại thư mục này. Với dịch vụ khác, trả về `index.html` cho mọi đường dẫn và dùng HTTPS.

## Giới hạn đã biết

- Thanh toán và hoàn tiền được mô phỏng, không có tiền thật.
- Mã phiên đăng nhập chưa được ký và mật khẩu kỹ thuật viên lưu dạng thô, nên chưa dùng được cho hệ thống thật.
- Chưa tính giờ đến dự kiến, vì địa chỉ khách không có tọa độ.
- Dữ liệu nằm trong một file JSON, chỉ hợp với quy mô demo.
