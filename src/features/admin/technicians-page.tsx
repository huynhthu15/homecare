import { toast } from 'sonner'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { RatingValue } from '@/components/ui/rating'
import { Loaded } from '@/components/ui/states'
import { SwitchRow } from '@/components/ui/switch-row'
import { errorMessage } from '@/lib/api'
import { domainLabel } from '@/lib/format'
import { dateKey, formatDateKey } from '@/lib/schedule'
import { useAdminTechnicians, useSetTechnicianActive, type AdminTechnician } from './admin-queries'

export default function AdminTechniciansPage() {
  return (
    <>
      <PageHeader title="Kỹ thuật viên" description="Người ngừng nhận việc không hiện ra khi khách đặt lịch. Việc đã giao vẫn giữ nguyên." />
      <Loaded queries={[useAdminTechnicians()]}>
        {(technicians) => <ul className="grid gap-4 md:grid-cols-2">{technicians.map((item) => <li key={item.id}><TechnicianCard item={item} /></li>)}</ul>}
      </Loaded>
    </>
  )
}

function TechnicianCard({ item }: { item: AdminTechnician }) {
  const setActive = useSetTechnicianActive()
  const daysOff = item.daysOff.filter((day) => day >= dateKey())
  const rows = [
    ['Mã', item.code],
    ['Điện thoại', item.phone],
    ['Nhận việc', item.domains.map(domainLabel).join(', ')],
    ['Đang giữ', `${item.openJobs} việc, ${item.todayJobs} việc hôm nay`],
    ['Ngày nghỉ sắp tới', daysOff.length > 0 ? daysOff.slice(0, 4).map(formatDateKey).join(', ') : 'Không có'],
  ]
  return (
    <Card className="h-full">
      <div className="flex items-center gap-3">
        <Avatar name={item.name} className="size-12" />
        <div className="min-w-0"><h2 className="font-semibold">{item.name}</h2><RatingValue value={item.rating} count={item.ratingCount} className="text-sm" /></div>
      </div>
      <dl className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-sm">
        {rows.map(([label, value]) => <div key={label} className="contents"><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
      </dl>
      <div className="mt-3 border-t border-line">
        <SwitchRow
          label={`${item.name} nhận việc mới`}
          detail={item.active ? 'Khách đang đặt được người này' : 'Khách không thấy người này'}
          checked={item.active}
          onChange={() => setActive.mutate({ id: item.id, active: !item.active }, { onError: (error) => toast.error(errorMessage(error)) })}
        />
      </div>
    </Card>
  )
}
