import { ArrowLeft, CalendarPlus, Check, SearchX } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { PriceLines } from '@/components/price-lines'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { RatingValue } from '@/components/ui/rating'
import { EmptyState, Loaded } from '@/components/ui/states'
import { domainLabel } from '@/lib/format'
import { paymentFeeNote, quoteBooking } from '@/lib/pricing'
import { useBookingOptions, useRepairOptions, useReviews, useServices, useTechnicians } from '@/lib/queries'
import type { BookingOptions, RepairOptions, Service } from '@/lib/types'
import { ReviewList } from './review-list'
import { TechnicianRow } from './technician-row'

export default function ServicePage() {
  const { id = '' } = useParams()
  return (
    <>
      <Link to="/services" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Dịch vụ</Link>
      <Loaded queries={[useServices(), useBookingOptions(), useRepairOptions()]}>
        {(services, options, repair) => {
          const service = services.find((item) => item.id === id)
          return service
            ? <Detail key={id} service={service} options={options} repair={repair} />
            : (
              <>
                <PageHeader title="Dịch vụ" hidden />
                <EmptyState icon={SearchX} title="Dịch vụ này không còn nữa" action={<Link to="/services" className={buttonClass('primary')}>Xem các dịch vụ khác</Link>} />
              </>
            )
        }}
      </Loaded>
    </>
  )
}

function Detail({ service, options, repair }: { service: Service; options: BookingOptions; repair: RepairOptions }) {
  const quote = quoteBooking({ service, options, repair, addOnIds: [], voucher: '' })
  return (
    <>
      <PageHeader title={service.title} description={service.description} action={<RatingValue value={service.rating} count={service.ratingCount} className="text-base" />} />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-2 min-w-0 space-y-4 lg:order-1">
          {Boolean(service.includes?.length) && (
            <Card title="Kỹ thuật viên sẽ làm">
              <ul className="grid gap-3 sm:grid-cols-2">
                {service.includes!.map((item) => <li key={item} className="flex gap-2"><Check size={20} className="mt-0.5 shrink-0 text-success" aria-hidden />{item}</li>)}
              </ul>
            </Card>
          )}
          <Card title="Người nhận dịch vụ này"><Technicians domain={service.domain} /></Card>
          <Card title="Đánh giá gần đây">
            <Loaded queries={[useReviews({ serviceId: service.id, limit: 6 })]}>{(reviews) => <ReviewList reviews={reviews} show="technician" />}</Loaded>
          </Card>
        </div>
        <div className="order-1 lg:sticky lg:top-20 lg:order-2">
          <Card title="Giá một lần đặt cơ bản" description={`${domainLabel(service.domain)}, khoảng ${service.duration}`}>
            <PriceLines quote={quote} />
            <Link to={`/book?service=${encodeURIComponent(service.id)}`} className={buttonClass('cta', 'mt-4 h-12 w-full !text-base')}><CalendarPlus size={18} aria-hidden />Đặt lịch</Link>
            <p className="mt-3 text-sm text-muted">{paymentFeeNote(options.paymentProtectionRate)}</p>
            {service.domain === 'Repair' && <p className="mt-2 text-sm text-muted">Bảo hành {repair.warrantyDurationDays} ngày cho lỗi đã sửa.</p>}
          </Card>
        </div>
      </div>
    </>
  )
}

function Technicians({ domain }: { domain: string }) {
  return (
    <Loaded queries={[useTechnicians()]}>
      {(technicians) => (
        <ul className="divide-y divide-line">
          {technicians.filter((item) => item.domains.includes(domain)).map((item) => <li key={item.id}><TechnicianRow technician={item} /></li>)}
        </ul>
      )}
    </Loaded>
  )
}
