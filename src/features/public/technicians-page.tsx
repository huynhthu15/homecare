import { useSearchParams } from 'react-router-dom'
import { cardClass } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { domainLabel } from '@/lib/format'
import { useTechnicians } from '@/lib/queries'
import { TechnicianRow } from './technician-row'

const groups = ['', 'Cleaning', 'Repair', 'Appliance']

export default function TechniciansPage() {
  const [params, setParams] = useSearchParams()
  const group = groups.includes(params.get('group') ?? '') ? params.get('group') ?? '' : ''
  return (
    <>
      <PageHeader title="Kỹ thuật viên" description="Xem kinh nghiệm và đánh giá trước khi chọn người đến nhà bạn." />
      <ChoiceGroup legend="Làm được việc" className="mb-5 flex flex-wrap gap-2">
        {groups.map((item) => (
          <Choice key={item} name="group" checked={group === item} onChange={() => setParams(item ? { group: item } : {}, { replace: true })} className="items-center !px-4 !py-2 font-semibold">{item ? domainLabel(item) : 'Tất cả'}</Choice>
        ))}
      </ChoiceGroup>
      <Loaded queries={[useTechnicians()]}>
        {(technicians) => (
          <ul className="grid gap-4 md:grid-cols-2">
            {technicians.filter((item) => !group || item.domains.includes(group)).sort((a, b) => b.rating - a.rating || b.jobs - a.jobs).map((item) => (
              <li key={item.id} className={`${cardClass} px-4 py-1`}>
                <TechnicianRow technician={item} />
                <p className="border-t border-line py-3 text-sm text-muted">{item.area}. {item.jobs.toLocaleString('vi-VN')} lượt đã làm.</p>
              </li>
            ))}
          </ul>
        )}
      </Loaded>
    </>
  )
}
