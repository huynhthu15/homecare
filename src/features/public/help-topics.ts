export interface Question {
  q: string
  a: string
}

export interface Topic {
  id: string
  title: string
  questions: Question[]
}

/** Answers describe what the app really does; change both together. */
export const helpTopics: Topic[] = [
  {
    id: 'booking',
    title: 'Đặt lịch',
    questions: [
      { q: 'Đặt lịch gồm những bước nào?', a: 'Chọn dịch vụ, mô tả việc cần làm, chọn giờ và kỹ thuật viên, rồi xác nhận. Giá hiện trong suốt quá trình và bạn chỉ quyết định ở bước cuối.' },
      { q: 'Tôi cần người đến ngay thì làm sao?', a: 'Khi đặt lịch sửa chữa, chọn mức Ưu tiên (có mặt trong 2 giờ, thêm 65.000 đ) hoặc Khẩn cấp (trong 60 phút, thêm 140.000 đ). Kỹ thuật viên tới trong khoảng 08:00 đến 20:00, nên ngoài giờ đó bạn hãy chọn ngày giờ khác.' },
      { q: 'Tôi chọn kỹ thuật viên được không?', a: 'Được. Trang Kỹ thuật viên có kinh nghiệm, chứng chỉ và đánh giá của từng người. Khi đặt lịch, người đang bận vào giờ bạn chọn sẽ không chọn được.' },
      { q: 'Tôi đặt cho nhà ba mẹ được không?', a: 'Được. Lưu nhiều nơi trong Sổ địa chỉ, rồi chọn nơi cần làm ở bước Chi tiết.' },
    ],
  },
  {
    id: 'policy',
    title: 'Đổi, hủy và hoàn tiền',
    questions: [
      { q: 'Hủy lịch có mất phí không?', a: 'Không, nếu kỹ thuật viên chưa lên đường. Tiền đã trả online được hoàn toàn bộ. Khi kỹ thuật viên đang di chuyển hoặc đang làm thì không hủy được nữa, bạn hãy gọi hoặc nhắn cho họ.' },
      { q: 'Tôi muốn đổi sang giờ khác?', a: 'Mở lịch hẹn và chọn Đổi lịch. Bạn đổi được ngày, giờ và cả kỹ thuật viên, không mất phí. Kỹ thuật viên sẽ xác nhận lại giờ mới.' },
      { q: 'Kỹ thuật viên từ chối thì sao?', a: 'Bạn chọn người khác và không phải trả tiền lại, hoặc hủy để được hoàn toàn bộ.' },
    ],
  },
  {
    id: 'payment',
    title: 'Thanh toán',
    questions: [
      { q: 'Có những cách trả tiền nào?', a: 'VNPay, MoMo, NAPAS và tiền mặt. Trong bản này các cổng online được mô phỏng, không có khoản tiền thật nào bị trừ.' },
      { q: 'Giá gồm những gì?', a: 'Giá dịch vụ và phí nền tảng. Lịch sửa chữa có thêm phí chẩn đoán và bảo hành. Lúc thanh toán có thêm phí bảo vệ giao dịch 1,5% và phí cổng thanh toán, nếu có.' },
      { q: 'Dùng mã ưu đãi ở đâu?', a: 'Ở bước xác nhận khi đặt lịch. Mỗi lịch hẹn dùng được một mã. Các mã đang có nằm ở trang Ưu đãi.' },
    ],
  },
  {
    id: 'after',
    title: 'Sau khi làm xong',
    questions: [
      { q: 'Lỗi cũ quay lại thì sao?', a: 'Lịch sửa chữa được bảo hành 14 ngày. Mở lịch hẹn đã xong và chọn Yêu cầu bảo hành, kỹ thuật viên đến kiểm tra lại miễn phí.' },
      { q: 'Tôi xem ảnh trước và sau ở đâu?', a: 'Trong lịch hẹn, phần Báo cáo hoàn thành. Kỹ thuật viên phải gửi đủ hai ảnh mới kết thúc được công việc.' },
      { q: 'Đánh giá của tôi hiện ở đâu?', a: 'Trên hồ sơ kỹ thuật viên và trang dịch vụ, với tên viết gọn của bạn.' },
    ],
  },
]
