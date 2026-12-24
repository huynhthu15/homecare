import type { UseQueryResult } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { rushHours } from '@/lib/schedule'
import type { Urgency } from '@/lib/types'
import { slotOf, slotsFor, urgencyOf } from './draft'
import { DayAndTime, TechnicianChoice } from './schedule-picker'
import type { StepProps } from './step-props'

interface Props extends StepProps {
  availability: UseQueryResult<string[]>
}

export function ScheduleStep({ draft, catalogue, service, errors, update, availability }: Props) {
  const urgency = urgencyOf(draft, service, catalogue)
  return (
    <div className="space-y-6">
      {urgency?.minutes
        ? <RushArrival urgency={urgency} time={slotOf(draft, service, catalogue)?.time} onStandard={() => update({ urgencyId: catalogue.repair.urgencyLevels[0]?.id ?? '' })} />
        : <DayAndTime date={draft.date} time={draft.time} slots={slotsFor(service?.domain, catalogue)} error={errors.time} onChange={update} />}
      <TechnicianChoice
        technicians={catalogue.technicians}
        domain={service?.domain}
        selected={draft.technicianId}
        availability={availability}
        error={errors.technician}
        onSelect={(technicianId) => update({ technicianId })}
      />
    </div>
  )
}

/** Paid urgency has no slots to pick: the technician comes as soon as promised. */
function RushArrival({ urgency, time, onStandard }: { urgency: Urgency; time?: string; onStandard: () => void }) {
  return (
    <section aria-label="Giờ đến" className="rounded-control bg-primary-soft p-4">
      {time ? (
        <>
          <p className="text-lg font-semibold">Hôm nay, trước {time}</p>
          <p className="mt-1 text-sm">Mức {urgency.label.toLowerCase()}: kỹ thuật viên có mặt trong {urgency.eta}.</p>
        </>
      ) : (
        <>
          <p role="alert" className="font-semibold">Lúc này không kịp đến trong giờ làm việc</p>
          <p className="mt-1 text-sm">Việc gấp chỉ nhận khi kỹ thuật viên tới được trong khoảng {rushHours} cùng ngày.</p>
        </>
      )}
      <Button variant="secondary" className="mt-3" onClick={onStandard}>Chọn ngày giờ khác, không phụ phí</Button>
    </section>
  )
}
