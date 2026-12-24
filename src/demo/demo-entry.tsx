import { ClipboardList, House, LayoutDashboard } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { errorMessage } from '@/lib/api'
import { useSingleMutation } from '@/lib/use-single-mutation'
import { demoRoles, enterDemo } from './demo-mode'

const details = {
  customer: { icon: House, detail: 'Đặt lịch, theo dõi, thanh toán' },
  technician: { icon: ClipboardList, detail: 'Nhận việc, chia sẻ vị trí, báo cáo' },
  admin: { icon: LayoutDashboard, detail: 'Điều phối, giá dịch vụ, doanh thu' },
}

/** One-click entry on the login page of the demo build. */
export function DemoEntry() {
  const enter = useSingleMutation({ mutationFn: enterDemo })

  return (
    <section aria-labelledby="demo-title" className="rounded-card border border-line bg-surface p-4 shadow-card">
      <h2 id="demo-title" className="font-semibold">Xem thử ngay, không cần tài khoản</h2>
      <p className="mt-1 text-sm text-muted">Dữ liệu mẫu chỉ nằm trong trình duyệt của bạn.</p>
      <div className="mt-4 grid gap-3 ">
        {demoRoles.map(({ role, label, account }) => {
          const { icon: Icon, detail } = details[role]
          return (
            <Button key={role} variant="secondary" disabled={enter.isPending} onClick={() => enter.mutate(account, { onError: (error) => toast.error(errorMessage(error)) })} className="flex-col !items-start py-3 text-left">
              <span className="flex items-center gap-2"><Icon size={18} className="text-primary" aria-hidden />{label}</span>
              <span className="text-xs font-normal text-muted">{detail}</span>
            </Button>
          )
        })}
      </div>
    </section>
  )
}
