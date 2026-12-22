import { CalendarCheck, MapPinned, ShieldCheck } from 'lucide-react'
import { useEffect, type ReactNode } from 'react'
import { ThemeToggle } from '@/app/theme-toggle'
import { Logo } from '@/components/logo'

const points = [
  { icon: CalendarCheck, title: 'Đặt lịch trong bốn bước', detail: 'Biết giá trước khi xác nhận.' },
  { icon: MapPinned, title: 'Theo dõi kỹ thuật viên', detail: 'Xem tiến độ và vị trí khi họ đang đến.' },
  { icon: ShieldCheck, title: 'Có báo cáo sau khi làm', detail: 'Ảnh trước và sau được lưu trong lịch hẹn.' },
]

export function AuthLayout({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  useEffect(() => {
    document.title = `${title} | HomeCare`
  }, [title])

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col justify-between bg-sky-950 p-12 text-white lg:flex">
        <Logo />
        <div className="max-w-md">
          <p className="text-4xl font-bold leading-tight">Nhà cửa có người lo, bạn chỉ cần chọn giờ.</p>
          <ul className="mt-10 space-y-6">
            {points.map(({ icon: Icon, title: heading, detail }) => (
              <li key={heading} className="flex gap-4">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-control bg-white/10 text-orange-300"><Icon size={22} aria-hidden /></span>
                <span><span className="block font-semibold">{heading}</span><span className="text-sky-100">{detail}</span></span>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-sky-200">Dành cho khách hàng và kỹ thuật viên HomeCare</p>
      </aside>

      <main className="flex flex-col px-5 py-5 sm:px-10">
        <div className="flex items-center justify-between lg:justify-end">
          <span className="lg:hidden"><Logo /></span>
          <ThemeToggle />
        </div>
        <div className="m-auto w-full max-w-md py-8">
          <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
          <p className="mt-2 text-muted">{description}</p>
          {children}
        </div>
      </main>
    </div>
  )
}
