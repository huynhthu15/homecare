import { Search, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { domainLabel, matchesText } from '@/lib/format'
import { useServices } from '@/lib/queries'
import type { Service } from '@/lib/types'
import { useStartingPrice } from '@/lib/use-starting-price'
import { ServiceCard } from './service-card'

const groups = ['Cleaning', 'Repair', 'Appliance']
const orders = [
  { id: 'popular', label: 'Được đánh giá nhiều' },
  { id: 'price', label: 'Giá thấp trước' },
  { id: 'rating', label: 'Điểm cao trước' },
]

export default function ServicesPage() {
  return (
    <>
      <PageHeader title="Dịch vụ" description="Giá của một lần đặt cơ bản, chưa gồm phí khi thanh toán." />
      <Loaded queries={[useServices()]}>{(services) => <Catalogue services={services} />}</Loaded>
    </>
  )
}

function Catalogue({ services }: { services: Service[] }) {
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState(params.get('q') ?? '')
  const group = groups.includes(params.get('group') ?? '') ? params.get('group')! : ''
  const order = orders.some((item) => item.id === params.get('sort')) ? params.get('sort')! : 'popular'
  const priceOf = useStartingPrice()

  // Kept in the address, so a filtered list can be shared and survives going back.
  const update = (key: string, value: string) =>
    setParams((current) => {
      if (value) current.set(key, value)
      else current.delete(key)
      return current
    }, { replace: true })

  const price = (item: Service) => priceOf(item) ?? item.price
  const compare: Record<string, (a: Service, b: Service) => number> = {
    popular: (a, b) => (b.ratingCount ?? 0) - (a.ratingCount ?? 0),
    price: (a, b) => price(a) - price(b),
    rating: (a, b) => b.rating - a.rating,
  }
  const visible = services
    .filter((item) => (!group || item.domain === group) && matchesText(`${item.title} ${item.description} ${domainLabel(item.domain)}`, keyword))
    .sort(compare[order])

  // Untouched, the list is easier to scan by kind of work; a search or another order needs one list.
  const grouped = !group && !keyword.trim() && order === 'popular'

  return (
    <>
      <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
        <label className="relative block">
          <span className="mb-1.5 block text-sm font-semibold">Tìm dịch vụ</span>
          <Search size={18} className="absolute bottom-3.5 left-3 text-muted" aria-hidden />
          <input type="search" className="control pl-10" placeholder="Ví dụ: máy lạnh, rò nước, khóa cửa" value={keyword} onChange={(event) => {
            setKeyword(event.target.value)
            update('q', event.target.value)
          }} />
        </label>
        <ChoiceGroup legend="Nhóm" className="-m-1 flex gap-2 overflow-x-auto p-1 [&>label]:shrink-0 sm:flex-wrap">
          {['', ...groups].map((item) => (
            <Choice key={item} name="group" checked={group === item} onChange={() => update('group', item)} className="items-center !px-4 !py-2 font-semibold">{item ? domainLabel(item) : 'Tất cả'}</Choice>
          ))}
        </ChoiceGroup>
      </div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <p role="status" className="text-sm text-muted">{visible.length} dịch vụ</p>
        <label className="w-auto">
          <span className="sr-only">Sắp xếp</span>
          <select className="control w-auto pr-8 !text-sm" value={order} onChange={(event) => update('sort', event.target.value === 'popular' ? '' : event.target.value)}>
            {orders.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
          </select>
        </label>
      </div>
      {visible.length === 0 && <EmptyState icon={SearchX} title="Không có dịch vụ phù hợp" description="Thử từ khóa ngắn hơn hoặc chọn nhóm khác." />}
      {grouped
        ? groups.map((item) => (
          <section key={item} aria-labelledby={`group-${item}`} className="mb-8">
            <h2 id={`group-${item}`} className="mb-3 text-lg font-semibold">{domainLabel(item)}</h2>
            <Cards services={visible.filter((service) => service.domain === item)} priceOf={priceOf} />
          </section>
        ))
        : <Cards services={visible} priceOf={priceOf} />}
    </>
  )
}

const Cards = ({ services, priceOf }: { services: Service[]; priceOf: (service: Service) => number | undefined }) => (
  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
    {services.map((item) => <li key={item.id}><ServiceCard service={item} price={priceOf(item)} /></li>)}
  </ul>
)
