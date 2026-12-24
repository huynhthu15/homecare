import { ArrowRight, CalendarPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { DemoEntry } from '@/demo/demo-entry'
import { isDemo } from '@/demo/demo-mode'
import { useReviews, useServices, useTechnicians } from '@/lib/queries'
import { Questions } from './help-page'
import { helpTopics } from './help-topics'
import { PriceBoard } from './price-board'
import { ProblemFinder } from './problem-finder'
import { ReviewList } from './review-list'
import { TechnicianRow } from './technician-row'
import { VisitStory } from './visit-story'

const asked = [helpTopics[1]!.questions[0]!, helpTopics[2]!.questions[1]!, helpTopics[3]!.questions[0]!]

export default function LandingPage() {
  return (
    <>
    <PageHeader title="HomeCare" hidden />
    <div className="space-y-16">
      <section className="grid items-center gap-8 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div>
          <h2 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight sm:text-5xl">Nhà có việc cần người làm? Đặt một lần là xong.</h2>
          <p className="mt-4 max-w-xl text-lg text-muted">Vệ sinh, sửa chữa và bảo trì thiết bị tại TP.HCM. Biết giá trước khi đặt, thấy kỹ thuật viên đang ở đâu.</p>
          <Link to="/book" className={buttonClass('cta', 'mt-6 h-12 px-6 !text-base')}><CalendarPlus size={18} aria-hidden />Đặt lịch</Link>
          <ProblemFinder />
        </div>
        {isDemo ? <DemoEntry /> : <VisitStory />}
      </section>

      <section aria-labelledby="prices">
        <SectionTitle id="prices" title="Bảng giá" link={{ to: '/services', label: 'Xem tất cả dịch vụ' }} />
        <Loaded queries={[useServices()]}>{(services) => <PriceBoard services={services} />}</Loaded>
      </section>

      {isDemo && <section aria-label="Một lần hẹn diễn ra thế nào" className="mx-auto max-w-xl"><VisitStory /></section>}

      <div className="grid items-start gap-10 lg:grid-cols-2">
        <section aria-labelledby="people">
          <SectionTitle id="people" title="Người sẽ đến nhà bạn" link={{ to: '/technicians', label: 'Xem hồ sơ' }} />
          <Loaded queries={[useTechnicians()]}>
            {(technicians) => (
              <ul className={`${cardClass} divide-y divide-line px-4 py-1`}>
                {technicians.slice(0, 4).map((item) => <li key={item.id}><TechnicianRow technician={item} /></li>)}
              </ul>
            )}
          </Loaded>
        </section>
        <section aria-labelledby="reviews">
          <SectionTitle id="reviews" title="Khách vừa đánh giá" />
          <div className={`${cardClass} p-4 sm:p-5`}>
            <Loaded queries={[useReviews({ limit: 4 })]}>{(reviews) => <ReviewList reviews={reviews} show="service" />}</Loaded>
          </div>
        </section>
      </div>

      <section aria-labelledby="questions" className="grid gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div>
          <h2 id="questions" className="text-2xl font-bold tracking-tight">Trước khi đặt lịch</h2>
          <Link to="/help" className={buttonClass('ghost', '-ml-4 mt-2')}>Xem tất cả câu hỏi</Link>
        </div>
        <Questions items={asked} />
      </section>

      <section className="flex flex-col items-start gap-4 border-t border-line pt-10 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-2xl font-bold tracking-tight">Chọn giờ, chọn người, xem giá rồi hãy quyết định.</h2>
        <Link to="/book" className={buttonClass('cta', 'h-12 px-6 !text-base')}><CalendarPlus size={18} aria-hidden />Đặt lịch</Link>
      </section>
    </div>
    </>
  )
}

function SectionTitle({ id, title, link }: { id: string; title: string; link?: { to: string; label: string } }) {
  return (
    <div className="mb-4 flex min-h-11 flex-wrap items-center justify-between gap-x-4">
      <h2 id={id} className="text-2xl font-bold tracking-tight">{title}</h2>
      {link && <Link to={link.to} className={buttonClass('ghost', '-mr-4')}>{link.label}<ArrowRight size={16} aria-hidden /></Link>}
    </div>
  )
}
