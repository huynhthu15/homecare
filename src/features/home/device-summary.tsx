import { Refrigerator } from 'lucide-react'
import { Link } from 'react-router-dom'
import { buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { HealthRing } from '@/components/ui/health-ring'
import { EmptyState } from '@/components/ui/states'
import type { Device } from '@/lib/types'

/** Weakest first. An average would hide the one device that needs attention. */
export function DeviceSummary({ devices }: { devices: Device[] }) {
  if (devices.length === 0) {
    return (
      <Card title="Thiết bị trong nhà">
        <EmptyState icon={Refrigerator} title="Chưa có thiết bị" action={<Link to="/devices" className={buttonClass('secondary')}>Thêm thiết bị</Link>} />
      </Card>
    )
  }
  return (
    <Card title="Tình trạng thiết bị" action={<Link to="/devices" className={buttonClass('ghost', '-my-2')}>Xem tất cả</Link>}>
      <ul className="divide-y divide-line">
        {[...devices].sort((a, b) => a.health - b.health).slice(0, 4).map((device) => (
          <li key={device.id}>
            <Link to={`/devices?device=${encodeURIComponent(device.id)}`} className="flex items-center gap-3 rounded-control py-3 transition-colors hover:bg-subtle">
              <HealthRing health={device.health} className="size-12" />
              <span className="min-w-0">
                <span className="block font-semibold">{device.name}</span>
                <span className="text-sm text-muted">{device.status}, {device.room.toLowerCase()}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
