import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { HealthRing, healthLabel } from '@/components/ui/health-ring'
import { errorMessage } from '@/lib/api'
import { useRemoveDevice } from '@/lib/home-queries'
import type { Device, Reminder } from '@/lib/types'
import { DeviceBookingLink } from './device-card'
import { DeviceForm } from './device-form'
import { DueBadge, ReminderActions, repeatText } from './reminder-actions'
import { ReminderForm } from './reminder-form'

export function DeviceDetails({ device, reminders, onRemoved }: { device: Device; reminders: Reminder[]; onRemoved: () => void }) {
  const [editing, setEditing] = useState(false)
  if (editing) return <DeviceForm device={device} onDone={() => setEditing(false)} />

  const rows = [
    ['Loại', device.type],
    ['Thương hiệu', device.brand],
    ['Bảo trì gần nhất', device.lastService],
    ['Bảo hành hãng', device.warranty],
  ].filter(([, value]) => value)

  return (
    <div className="space-y-6 p-4">
      <div className="flex items-center gap-4">
        <HealthRing health={device.health} className="size-20" />
        <div>
          <p className="text-lg font-semibold">{healthLabel(device.health)}</p>
          <p className="text-muted">{device.status}</p>
        </div>
      </div>
      {rows.length > 0 && (
        <dl className="grid grid-cols-2 gap-4 text-sm">
          {rows.map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
        </dl>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => setEditing(true)}><Pencil size={16} aria-hidden />Đổi thông tin</Button>
        <DeviceBookingLink device={device} />
      </div>
      <section>
        <h3 className="font-semibold">Nhắc việc</h3>
        {reminders.length === 0 && <p className="mt-1 text-sm text-muted">Chưa có nhắc việc nào.</p>}
        <ul className="divide-y divide-line">
          {reminders.map((item) => (
            <li key={item.id} className="py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{item.title}</p>
                  <p className="mt-0.5 text-sm text-muted">{[item.note, repeatText(item.repeatMonths)].filter(Boolean).join(' ')}</p>
                </div>
                <DueBadge reminder={item} />
              </div>
              <ReminderActions reminder={item} />
            </li>
          ))}
        </ul>
        <ReminderForm device={device} />
      </section>
      <RemoveDevice device={device} onRemoved={onRemoved} />
    </div>
  )
}

function RemoveDevice({ device, onRemoved }: { device: Device; onRemoved: () => void }) {
  const remove = useRemoveDevice()
  const [asking, setAsking] = useState(false)
  if (!asking) return <Button variant="ghost" className="-ml-4 !text-danger" onClick={() => setAsking(true)}><Trash2 size={16} aria-hidden />Xóa thiết bị</Button>
  return (
    <div role="group" aria-label="Xác nhận xóa thiết bị" className="rounded-control bg-danger-soft p-4 text-sm">
      <p className="font-medium text-danger">Xóa {device.name} cùng các nhắc việc chưa đặt lịch?</p>
      <div className="mt-3 flex gap-2">
        <Button variant="secondary" onClick={() => setAsking(false)}>Giữ lại</Button>
        <Button variant="danger" loading={remove.isPending} onClick={() => remove.mutate(device.id, {
          onSuccess: () => {
            toast.success(`Đã xóa ${device.name}`)
            onRemoved()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })}>Xóa</Button>
      </div>
    </div>
  )
}
