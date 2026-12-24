import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PriceLines } from '@/components/price-lines'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ApiError, errorMessage } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import { quoteBooking } from '@/lib/pricing'
import { useAvailability, useCreateBooking } from '@/lib/queries'
import { toScheduledAt } from '@/lib/schedule'
import { useSession } from '@/lib/session'
import { showFirstError } from '@/lib/show-first-error'
import type { Device, Reminder } from '@/lib/types'
import { DetailsStep } from './details-step'
import {
  NO_ORIGIN, bookedKey, draftKey, firstInvalidStep, readDraft, slotOf, startDraft, stepLabels, toBooking, urgencyOf, validateStep, type Catalogue, type Draft,
} from './draft'
import { ReviewStep } from './review-step'
import { ScheduleStep } from './schedule-step'
import { ServiceStep } from './service-step'
import { Stepper } from './stepper'
import { suitsDevice } from './suggest-service'

interface Props {
  catalogue: Catalogue
  address: string
  devices: Device[]
  reminders: Reminder[]
}

const technicianName = (draft: Draft, { technicians }: Catalogue) => technicians.find((item) => item.id === draft.technicianId)?.name

export function Wizard({ catalogue, address, devices, reminders }: Props) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const key = draftKey(useSession()?.id)
  const [draft, setDraft] = useState<Draft>(
    () => readDraft(key, params, { address, reminders }) ?? startDraft({ params, catalogue, address, devices, reminders }),
  )
  const [attempted, setAttempted] = useState(false)
  const createBooking = useCreateBooking()
  const client = useQueryClient()
  const heading = useRef<HTMLHeadingElement>(null)
  const finished = useRef(false)

  // A link that already names the service opens on the details; picking one later must not skip ahead.
  const [opening] = useState(() => (draft.origin !== NO_ORIGIN && draft.serviceId ? 1 : 0))
  // The step lives in the address so the browser's Back button moves between steps.
  const asked = params.has('step') ? Number(params.get('step')) - 1 : opening
  const step = Math.min(Math.max(Number.isInteger(asked) ? asked : 0, 0), firstInvalidStep(draft, catalogue))

  useEffect(() => {
    if (!finished.current) sessionStorage.setItem(key, JSON.stringify(draft))
  }, [draft, key])

  const shownStep = useRef(step)
  useEffect(() => {
    if (shownStep.current === step) return
    shownStep.current = step
    setAttempted(false)
    heading.current?.focus()
  }, [step])

  const service = catalogue.services.find((item) => item.id === draft.serviceId)
  const slot = slotOf(draft, service, catalogue)
  const availability = useAvailability(slot ? toScheduledAt(slot.date, slot.time) : null, service?.id)
  const quote = service && quoteBooking({
    service,
    options: catalogue.options,
    repair: catalogue.repair,
    urgency: urgencyOf(draft, service, catalogue),
    addOnIds: draft.addOnIds,
    voucher: draft.voucher,
  })
  const errors = validateStep(step, draft, catalogue, availability.data)
  const update = (changes: Partial<Draft>) => setDraft((current) => ({ ...current, ...changes }))

  /** A visit booked for one device or reminder is no longer about it once an unrelated service is chosen. */
  const chooseService = (serviceId: string) => {
    const next = catalogue.services.find((item) => item.id === serviceId)
    const person = catalogue.technicians.find((item) => item.id === draft.technicianId)
    const lost = person && next && !person.domains.includes(next.domain)
    if (lost) toast.info(`${person.name} không nhận dịch vụ này. Bạn chọn người khác ở bước Thời gian.`)
    const chosen = { serviceId, ...(lost && { technicianId: '' }) }
    const about = [draft.deviceName, devices.find((item) => item.id === draft.deviceId)?.type, reminders.find((item) => item.id === draft.reminderId)?.title].filter(Boolean).join(' ')
    if (!about || !next || suitsDevice(next, about)) return update(chosen)
    toast.info(`Đã bỏ liên kết với ${draft.deviceName || 'nhắc việc'}, vì dịch vụ này làm việc khác.`)
    update({ ...chosen, reminderId: undefined, deviceId: undefined, deviceName: undefined, note: '' })
  }

  const goTo = (next: number) =>
    setParams((current) => {
      current.set('step', String(next + 1))
      return current
    })

  const restart = () => {
    sessionStorage.removeItem(key)
    setDraft(startDraft({ params: new URLSearchParams(), catalogue, address, devices, reminders }))
    setAttempted(false)
    setParams({}, { replace: true })
  }

  const submit = () => {
    if (!quote) return
    // The chosen time may have passed while this page stayed open.
    const problem = firstInvalidStep(draft, catalogue)
    if (problem < 3) {
      goTo(problem)
      toast.error('Khung giờ đã chọn không còn dùng được. Hãy chọn lại.')
      return
    }
    createBooking.mutate(toBooking(draft, catalogue, quote), {
      onSuccess: (booking) => {
        finished.current = true
        sessionStorage.removeItem(key)
        sessionStorage.setItem(bookedKey(key), booking.id)
        const id = encodeURIComponent(booking.id)
        toast.success(`Đã đặt lịch ${booking.service}`)
        // Free visits and those from a reminder go straight to the technician; the latter are paid for later.
        navigate(draft.reminderId || booking.amount === 0 ? `/bookings/${id}` : `/payments/${id}`, { replace: true })
      },
      onError: (error) => {
        toast.error(errorMessage(error))
        // The refusal means something shown here is out of date: vouchers, the reminder or free times.
        for (const path of ['/booking-options', '/reminders']) void client.invalidateQueries({ queryKey: [path] })
        const taken = technicianName(draft, catalogue)
        void availability.refetch().then(({ data }) => {
          if (taken && data?.includes(taken)) goTo(2)
          else if (error instanceof ApiError && error.status === 409) update({ reminderId: undefined })
        })
      },
    })
  }

  const next = () => {
    setAttempted(true)
    if (Object.keys(errors).length > 0) return void showFirstError()
    if (step === 3) submit()
    else goTo(step + 1)
  }

  const forward = (className: string) => (
    <Button variant="cta" className={className} loading={createBooking.isPending} onClick={next}>
      {step === 3 ? 'Xác nhận đặt lịch' : 'Tiếp tục'}
      {step < 3 && <ArrowRight size={18} aria-hidden />}
    </Button>
  )
  const stepProps = { draft, catalogue, service, errors: attempted ? errors : {}, update }

  return (
    <div className="grid items-start gap-4 pb-20 lg:grid-cols-[minmax(0,1fr)_20rem] lg:pb-0">
      <Card>
        <Stepper step={step} onSelect={goTo} />
        <div className="mb-4 mt-6 flex items-center justify-between gap-3">
          {/* Focused by code when the step changes. unslop-anything-ignore focus-removed */}
          <h2 ref={heading} tabIndex={-1} className="text-xl font-semibold outline-none">{stepLabels[step]}</h2>
          {draft.serviceId && <Button variant="ghost" onClick={restart}><RotateCcw size={16} aria-hidden />Làm lại</Button>}
        </div>
        {step === 0 && <ServiceStep {...stepProps} onChoose={chooseService} />}
        {step === 1 && <DetailsStep {...stepProps} />}
        {step === 2 && <ScheduleStep {...stepProps} availability={availability} />}
        {step === 3 && quote && <ReviewStep {...stepProps} quote={quote} onEdit={goTo} />}
      </Card>

      <aside className="hidden lg:sticky lg:top-20 lg:block">
        <Card title="Tạm tính">
          {quote ? <PriceLines quote={quote} /> : <p className="text-sm text-muted">Chọn dịch vụ để xem giá.</p>}
          {forward('mt-4 h-12 w-full')}
        </Card>
      </aside>

      <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 border-t border-line bg-surface p-3 lg:static lg:border-0 lg:bg-transparent lg:p-0">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          {step > 0 && (
            <Button variant="secondary" onClick={() => goTo(step - 1)} aria-label="Quay lại bước trước">
              <ArrowLeft size={18} aria-hidden /><span className="hidden sm:inline">Quay lại</span>
            </Button>
          )}
          <p className="mr-auto text-sm lg:hidden">
            <span className="block text-muted">Tạm tính</span>
            <span className="text-base font-bold tabular-nums">{quote ? formatCurrency(quote.total) : 'Chưa chọn'}</span>
          </p>
          {forward('lg:hidden')}
        </div>
      </div>
    </div>
  )
}
