import { Clock3, Search } from 'lucide-react'
import { useState } from 'react'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { RatingValue } from '@/components/ui/rating'
import { EmptyState } from '@/components/ui/states'
import { domainLabel, formatCurrency, matchesText } from '@/lib/format'
import { startingPrice } from '@/lib/pricing'
import type { StepProps } from './step-props'

const domains = ['Cleaning', 'Repair', 'Appliance']

export function ServiceStep({ draft, catalogue, errors, onChoose }: StepProps & { onChoose: (id: string) => void }) {
  const [keyword, setKeyword] = useState('')
  const [group, setGroup] = useState('')
  const matches = catalogue.services.filter((item) => (!group || item.domain === group) && matchesText(`${item.title} ${item.description}`, keyword))

  return (
    <div className="space-y-6">
      <label className="relative block">
        <span className="sr-only">Tìm dịch vụ</span>
        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
        <input type="search" value={keyword} onChange={(event) => setKeyword(event.target.value)} className="control pl-10" placeholder="Ví dụ: máy lạnh, rò nước, khóa cửa" />
      </label>
      <ChoiceGroup legend="Nhóm" className="-m-1 flex gap-2 overflow-x-auto p-1 [&>label]:shrink-0 sm:flex-wrap">
        {['', ...domains].map((item) => (
          <Choice key={item} name="service-group" checked={group === item} onChange={() => setGroup(item)} className="items-center !px-4 !py-2 font-semibold">{item ? domainLabel(item) : 'Tất cả'}</Choice>
        ))}
      </ChoiceGroup>
      <p className="text-sm text-muted">Giá của một lần đặt cơ bản, chưa gồm phí khi thanh toán.</p>
      {errors.service && <p role="alert" className="text-sm font-medium text-danger">{errors.service}</p>}
      {domains.map((domain) => {
        const services = matches.filter((item) => item.domain === domain)
        if (services.length === 0) return null
        return (
          <ChoiceGroup key={domain} legend={domainLabel(domain)} className="grid gap-3 sm:grid-cols-2">
            {services.map((item) => (
              <Choice key={item.id} name="service" checked={draft.serviceId === item.id} onChange={() => onChoose(item.id)} className="flex-col !p-4">
                <span className="text-base font-semibold">{item.title}</span>
                <span className="mt-1 text-muted">{item.description}</span>
                <span className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-1 pt-3">
                  <span className="font-bold">Từ {formatCurrency(startingPrice(item, catalogue.options, catalogue.repair))}</span>
                  <span className="flex items-center gap-1 text-muted"><Clock3 size={14} aria-hidden />{item.duration}</span>
                  <RatingValue value={item.rating} count={item.ratingCount === 0 ? 0 : undefined} />
                </span>
              </Choice>
            ))}
          </ChoiceGroup>
        )
      })}
      {matches.length === 0 && <EmptyState icon={Search} title="Không có dịch vụ phù hợp" description="Thử từ khóa ngắn hơn, chẳng hạn tên thiết bị." />}
    </div>
  )
}
