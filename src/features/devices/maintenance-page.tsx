import { BellPlus, CircleCheck, Refrigerator, Wrench } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { monthName, monthOf } from '@/lib/calendar'
import { formatDay } from '@/lib/format'
import { useDevices, useReminders } from '@/lib/queries'
import { dateKey } from '@/lib/schedule'
import type { Device, Reminder } from '@/lib/types'
import { DueBadge, ReminderActions, repeatText } from './reminder-actions'
import { ReminderForm } from './reminder-form'

const HISTORY = 8

/** Overdue work first, then month by month. */
function groupByMonth(reminders: Reminder[], today = dateKey()) {
  const groups = new Map<string, Reminder[]>()
  for (const item of [...reminders].sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
    const title = item.status === 'pending' && item.dueDate < today ? 'Quá hạn' : monthName(monthOf(item.dueDate))
    groups.set(title, [...(groups.get(title) ?? []), item])
  }
  return [...groups]
}

export default function MaintenancePage() {
  const devices = useDevices()
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader
        title="Kế hoạch bảo trì"
        description="Việc lặp lại tự được nhắc cho lần sau khi bạn làm xong."
        action={Boolean(devices.data?.length) && <Button onClick={() => setAdding(true)}><BellPlus size={18} aria-hidden />Thêm nhắc việc</Button>}
      />
      <Loaded queries={[useReminders(), devices]}>{(reminders, list) => <Plan reminders={reminders} devices={list} />}</Loaded>
      <Dialog open={adding} onOpenChange={setAdding} keepOpen title="Thêm nhắc việc">
        <ReminderForm devices={devices.data} onDone={() => setAdding(false)} />
      </Dialog>
    </>
  )
}

function Plan({ reminders, devices }: { reminders: Reminder[]; devices: Device[] }) {
  const open = reminders.filter((item) => item.status !== 'done')
  const done = reminders.filter((item) => item.status === 'done').sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="space-y-4">
        {open.length === 0 && (
          <Card>
            {devices.length === 0
              ? <EmptyState icon={Refrigerator} title="Chưa có thiết bị nào" description="Thêm thiết bị trước, rồi hẹn ngày bảo trì cho từng cái." action={<Link to="/devices" className={buttonClass('primary')}>Thêm thiết bị</Link>} />
              : <EmptyState icon={Wrench} title="Chưa có việc nào cần nhắc" />}
          </Card>
        )}
        {groupByMonth(open).map(([title, items]) => (
          <Card key={title} title={title}>
            <ul className="divide-y divide-line">
              {items.map((item) => (
                <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold">{item.title}</p>
                      <p className="text-sm text-muted">{[item.deviceName, repeatText(item.repeatMonths).toLowerCase()].filter(Boolean).join(', ')}</p>
                    </div>
                    <DueBadge reminder={item} />
                  </div>
                  <ReminderActions reminder={item} />
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>
      <Card title="Đã làm">
        {done.length === 0 && <p className="text-sm text-muted">Chưa có việc nào hoàn tất.</p>}
        <ul className="space-y-3">
          {done.slice(0, HISTORY).map((item) => (
            <li key={item.id} className="flex gap-2 text-sm">
              <CircleCheck size={18} className="mt-0.5 shrink-0 text-success" aria-hidden />
              <span><span className="block font-medium">{item.title}</span><span className="text-muted">{[item.deviceName, item.completedAt && formatDay(item.completedAt)].filter(Boolean).join(', ')}</span></span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}
