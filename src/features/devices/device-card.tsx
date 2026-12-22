import { BellRing, CalendarPlus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { HealthRing, healthLabel } from '@/components/ui/health-ring'
import { describeDue } from '@/lib/schedule'
import type { Device, Reminder } from '@/lib/types'

interface Props {
  device: Device
  reminders: Reminder[]
  onOpen: () => void
}

export function DeviceCard({ device, reminders, onOpen }: Props) {
  const next = [...reminders].sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0]
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-center gap-4">
        <HealthRing health={device.health} className="size-16" />
        <div className="min-w-0">
          <h2 className="font-semibold">{device.name}</h2>
          <p className="text-sm text-muted">{device.room}</p>
          <p className="mt-1 text-sm font-medium">{healthLabel(device.health)}: {device.status.toLowerCase()}</p>
        </div>
      </div>
      <p className="mt-4 flex items-start gap-2 text-sm text-muted">
        <BellRing size={16} className="mt-0.5 shrink-0" aria-hidden />
        {next ? `${next.title}, ${describeDue(next.dueDate).label.toLowerCase()}` : 'Chưa có nhắc việc'}
      </p>
      <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
        <Button variant="secondary" onClick={onOpen} aria-label={`Chi tiết ${device.name}`}>Chi tiết</Button>
        <Link to={`/book?device=${encodeURIComponent(device.id)}`} aria-label={`Bảo trì ${device.name}`} className={buttonClass('primary')}>
          <CalendarPlus size={18} aria-hidden />Bảo trì
        </Link>
      </div>
    </Card>
  )
}
