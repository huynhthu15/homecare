import { addDays, dateKey, formatDateKey, toScheduledAt } from '@/lib/schedule'
import type { Booking, Payment, Reminder } from '@/lib/types'
import { ensureTechnicianData } from '../../backend/src/api'
import { initialData } from '../../backend/src/seed-data'
import { demoPhoto } from './demo-photo'

const CUSTOMER = 'USR-SAMPLE-001'
const TECHNICIAN = { id: 'TECH-088', name: 'Phạm Quốc Việt' }
const address = '12 Nguyễn Văn Linh, Quận 7, TP.HCM'
const MINUTE = 60_000

const past = [
  { days: 9, service: 'Vệ sinh máy lạnh', serviceId: 'cleaning-aircon', domain: 'Cleaning', amount: 212_000 },
  { days: 36, service: 'Sửa máy giặt', serviceId: 'repair-washer', domain: 'Repair', amount: 385_000 },
  { days: 64, service: 'Vệ sinh bếp', serviceId: 'cleaning-kitchen', domain: 'Cleaning', amount: 272_000 },
  { days: 95, service: 'Bảo trì tủ lạnh', serviceId: 'appliance-fridge', domain: 'Appliance', amount: 235_000 },
  { days: 126, service: 'Sửa chữa điện', serviceId: 'repair-electric', domain: 'Repair', amount: 340_000 },
  { days: 157, service: 'Vệ sinh máy lạnh', serviceId: 'cleaning-aircon', domain: 'Cleaning', amount: 192_000 },
]

/** Sample data dated around `now`, so the demo always opens on a home with something going on. */
export function createDemoData(now = new Date()) {
  const db = ensureTechnicianData(structuredClone(initialData))
  const today = dateKey(now)
  const ago = (minutes: number) => new Date(now.getTime() - minutes * MINUTE).toISOString()
  const halfHour = 30 * MINUTE
  const arrival = new Date(Math.ceil((now.getTime() + 10 * MINUTE) / halfHour) * halfHour).toISOString()

  const booking = (id: string, scheduledAt: string, rest: Partial<Booking>) => ({
    id, userId: CUSTOMER, scheduledAt, time: formatDateKey(dateKey(new Date(scheduledAt))), address, technician: TECHNICIAN.name, note: '', ...rest,
  })
  const job = (source: ReturnType<typeof booking>, rest: object) => ({
    id: source.id.replace('BK', 'HC'), bookingId: source.id, technicianId: TECHNICIAN.id, service: source.service,
    customer: 'Nguyễn Minh Khang', phone: '0908 245 688', address, time: source.time, scheduledAt: source.scheduledAt,
    status: source.status, fee: source.amount, note: source.note, priority: 'Tiêu chuẩn',
    checklist: ['Chụp ảnh trước', 'Vệ sinh theo gói dịch vụ', 'Dọn khu vực làm việc', 'Chụp ảnh sau'],
    createdAt: source.createdAt, ...rest,
  })

  const moving = booking('BK-DEMO-LIVE', arrival, {
    service: 'Vệ sinh máy lạnh', serviceId: 'cleaning-aircon', domain: 'Cleaning', status: 'Đang di chuyển', amount: 212_000,
    note: 'Gọi trước 10 phút khi đến nơi.', createdAt: ago(180), paymentId: 'TXN-DEMO-LIVE', paidAt: ago(178),
  })
  const unpaid = booking('BK-DEMO-NEXT', toScheduledAt(addDays(today, 3), '10:30'), {
    service: 'Sửa chữa điện', serviceId: 'repair-electric', domain: 'Repair', status: 'Chờ xác nhận thanh toán', amount: 286_000,
    note: 'Ổ cắm phòng bếp bị lỏng.', createdAt: ago(60),
  })
  const finished = past.map(({ days, ...service }, index) => {
    const at = toScheduledAt(addDays(today, -days), '10:00')
    return booking(`BK-DEMO-${index + 1}`, at, { ...service, status: 'Hoàn thành', createdAt: at, paymentId: `TXN-DEMO-${index + 1}`, paidAt: at })
  })
  const latest = finished[0]!
  const latestAt = (minutes: number) => new Date(Date.parse(latest.createdAt!) + minutes * MINUTE).toISOString()

  const payments = [moving, ...finished].map((item): Payment & { userId: string } => ({
    id: item.paymentId!, userId: CUSTOMER, bookingId: item.id, service: item.service!, method: 'MoMo', gateway: 'MoMo',
    amount: item.amount!, status: 'Thành công', createdAt: item.paidAt!,
  }))
  const dueIn: Record<string, number> = { 'RM-001': 4, 'RM-002': -2, 'RM-LINH-001': 2, 'RM-LINH-002': 9 }
  const notMine = (list: unknown[] = []) => (list as { userId?: string }[]).filter((item) => item.userId !== CUSTOMER)

  return {
    ...db,
    bookings: [...notMine(db.bookings), moving, unpaid, ...finished],
    payments: [...notMine(db.payments), ...payments],
    reminders: (db.reminders as Reminder[]).map((item) => ({ ...item, dueDate: addDays(today, dueIn[item.id] ?? 7) })),
    technicianJobs: [
      // The visitor's own visit is the one under way, so the other jobs wait for the days after.
      ...(db.technicianJobs as { id: string }[]).filter((item) => item.id !== 'HC-2408').map((item, index) => ({
        ...item, status: index === 0 ? 'Đã nhận' : 'Chờ nhận', scheduledAt: toScheduledAt(addDays(today, 1 + (index >> 1)), index % 2 ? '14:00' : '09:00'),
      })),
      job(moving, {
        history: [{ status: 'Chờ nhận', at: ago(178) }, { status: 'Đã nhận', at: ago(120) }, { status: 'Đang di chuyển', at: ago(12) }],
      }),
      job(latest, {
        reportId: 'RPT-DEMO', completedAt: latestAt(70),
        history: [
          { status: 'Chờ nhận', at: latestAt(-900) }, { status: 'Đã nhận', at: latestAt(-840) }, { status: 'Đang di chuyển', at: latestAt(-25) },
          { status: 'Đang thực hiện', at: latestAt(5) }, { status: 'Hoàn thành', at: latestAt(70) },
        ],
      }),
    ],
    technicianLocations: [
      { id: 'LOC-DEMO', technicianId: TECHNICIAN.id, jobId: 'HC-DEMO-LIVE', lat: 10.7412, lng: 106.7035, accuracy: '12 m', createdAt: ago(1) },
    ],
    technicianReports: [
      {
        id: 'RPT-DEMO', technicianId: TECHNICIAN.id, jobId: 'HC-DEMO-1', beforePhoto: demoPhoto(false), afterPhoto: demoPhoto(true),
        note: 'Đã rửa dàn lạnh và lưới lọc, máy chạy êm. Nên vệ sinh lại sau 3 tháng.', completedAt: latestAt(70),
      },
    ],
  }
}
