import { ArrowLeft, Award, CalendarPlus, UserX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { RatingValue } from '@/components/ui/rating'
import { EmptyState, Loaded } from '@/components/ui/states'
import { domainLabel } from '@/lib/format'
import { useReviews, useTechnicians } from '@/lib/queries'
import type { TechnicianOption } from '@/lib/types'
import { ReviewList } from './review-list'

export default function TechnicianPage() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to="/technicians" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Kỹ thuật viên</Link>
      <Loaded queries={[useTechnicians()]}>
        {(technicians) => {
          const technician = technicians.find((item) => item.id === id)
          return technician
            ? <Profile technician={technician} />
            : (
              <>
                <PageHeader title="Kỹ thuật viên" hidden />
                <EmptyState icon={UserX} title="Người này hiện không nhận việc" action={<Link to="/technicians" className={buttonClass('primary')}>Xem người khác</Link>} />
              </>
            )
        }}
      </Loaded>
    </>
  )
}

function Profile({ technician }: { technician: TechnicianOption }) {
  const rows = [
    ['Nhận việc', technician.domains.map(domainLabel).join(', ')],
    ['Khu vực', technician.area],
    ['Kinh nghiệm', technician.experience],
    ['Đã làm', `${technician.jobs.toLocaleString('vi-VN')} lượt`],
  ]
  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center">
        <Avatar name={technician.name} className="size-20 !text-2xl" />
        <div className="mr-auto">
          <PageHeader title={technician.name} bare />
          <p className="mt-1 text-muted">{technician.role}</p>
          <RatingValue value={technician.rating} count={technician.ratingCount} className="mt-1" />
        </div>
        <Link to={`/book?technician=${encodeURIComponent(technician.id)}`} className={buttonClass('cta')}><CalendarPlus size={18} aria-hidden />Đặt lịch với người này</Link>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="space-y-4">
          <Card>
            <dl className="space-y-3 text-sm">
              {rows.map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
            </dl>
          </Card>
          <Card title="Chứng chỉ">
            <ul className="space-y-3">
              {technician.certificates.map((item) => <li key={item} className="flex gap-2 text-sm font-medium"><Award size={18} className="shrink-0 text-primary" aria-hidden />{item}</li>)}
            </ul>
          </Card>
        </div>
        <Card title="Đánh giá gần đây">
          <Loaded queries={[useReviews({ technicianId: technician.id, limit: 10 })]}>{(reviews) => <ReviewList reviews={reviews} show="service" />}</Loaded>
        </Card>
      </div>
    </>
  )
}
