import { CalendarPlus, CalendarSearch, Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { activeBookings, isFinished } from '@/lib/booking-status'
import { matchesText } from '@/lib/format'
import { useBookings } from '@/lib/queries'
import type { Booking } from '@/lib/types'
import { BookingRow } from './booking-row'

const views = [
  { id: 'active', label: 'Đang xử lý' },
  { id: 'finished', label: 'Đã kết thúc' },
]

export default function BookingsPage() {
  return (
    <>
      <PageHeader
        title="Lịch hẹn"
        description="Chọn một lịch hẹn để xem tiến độ và vị trí kỹ thuật viên."
        action={<Link to="/book" className={buttonClass('cta')}><CalendarPlus size={18} aria-hidden />Đặt lịch mới</Link>}
      />
      <Loaded queries={[useBookings()]}>{(bookings) => <BookingList bookings={bookings} />}</Loaded>
    </>
  )
}

function BookingList({ bookings }: { bookings: Booking[] }) {
  // Kept in the address so Back returns to the same view.
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'finished' ? 'finished' : 'active'
  // Typing goes to local state first: address updates are too slow to feed a text field and drop letters.
  const [keyword, setKeyword] = useState(params.get('q') ?? '')

  const update = (key: string, value: string) =>
    setParams((current) => {
      if (value) current.set(key, value)
      else current.delete(key)
      return current
    }, { replace: true })

  const source = view === 'active'
    ? activeBookings(bookings)
    : bookings.filter((item) => isFinished(item.status)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const visible = source.filter((item) => matchesText(`${item.id} ${item.service} ${item.technician ?? ''}`, keyword))

  return (
    <Card>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <ChoiceGroup legend="Hiển thị" className="flex gap-2">
          {views.map((item) => (
            <Choice key={item.id} name="view" checked={view === item.id} onChange={() => update('view', item.id)} className="items-center !px-4 !py-2 font-semibold">
              {item.label}
            </Choice>
          ))}
        </ChoiceGroup>
        <label className="relative block sm:w-72">
          <span className="sr-only">Tìm lịch hẹn</span>
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="control pl-10" placeholder="Mã, dịch vụ, kỹ thuật viên" value={keyword} onChange={(event) => {
            setKeyword(event.target.value)
            update('q', event.target.value)
          }} />
        </label>
      </div>

      {visible.length > 0 ? (
        <ul className="divide-y divide-line">
          {visible.map((item) => <li key={item.id}><BookingRow booking={item} /></li>)}
        </ul>
      ) : (
        <EmptyState
          icon={CalendarSearch}
          title={keyword ? 'Không tìm thấy lịch hẹn phù hợp' : view === 'active' ? 'Không có lịch hẹn đang xử lý' : 'Chưa có lịch hẹn nào kết thúc'}
          description={keyword ? 'Thử mã lịch hẹn hoặc tên dịch vụ khác.' : undefined}
        />
      )}
    </Card>
  )
}
