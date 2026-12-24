import { Plus, Refrigerator } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Dialog } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { useDevices, useReminders } from '@/lib/queries'
import type { Device, Reminder } from '@/lib/types'
import { DeviceCard } from './device-card'
import { DeviceDetails } from './device-details'
import { DeviceForm } from './device-form'

export default function DevicesPage() {
  const [adding, setAdding] = useState(false)
  return (
    <>
      <PageHeader
        title="Thiết bị"
        action={<Button onClick={() => setAdding(true)}><Plus size={18} aria-hidden />Thêm thiết bị</Button>}
      />
      <Loaded queries={[useDevices(), useReminders()]}>
        {(devices, reminders) => <DeviceList devices={devices} reminders={reminders} />}
      </Loaded>
      <Dialog open={adding} onOpenChange={setAdding} keepOpen title="Thêm thiết bị">
        <DeviceForm onDone={() => setAdding(false)} />
      </Dialog>
    </>
  )
}

function DeviceList({ devices, reminders }: { devices: Device[]; reminders: Reminder[] }) {
  const [params, setParams] = useSearchParams()
  const rooms = [...new Set(devices.map((item) => item.room))]
  const [selectedRoom, setRoom] = useState('')
  const room = rooms.includes(selectedRoom) ? selectedRoom : ''
  const opened = devices.find((item) => item.id === params.get('device'))
  const visible = devices.filter((item) => !room || item.room === room).sort((a, b) => a.health - b.health)

  // Replaces the address, so Back leaves the page instead of opening the dialog again.
  const close = () => setParams({}, { replace: true })
  const openReminders = (device: Device) => reminders.filter((item) => item.deviceId === device.id && item.status !== 'done')

  if (devices.length === 0) {
    return <EmptyState icon={Refrigerator} title="Chưa có thiết bị nào" description="Thêm thiết bị để được nhắc bảo trì đúng hạn." />
  }

  return (
    <>
      <ChoiceGroup legend="Phòng" className="mb-5 flex flex-wrap gap-2">
        {['', ...rooms].map((item) => (
          <Choice key={item} name="room" checked={room === item} onChange={() => setRoom(item)} className="items-center !px-4 !py-2 font-semibold">
            {item || 'Tất cả'}
          </Choice>
        ))}
      </ChoiceGroup>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((item) => (
          <li key={item.id}>
            <DeviceCard device={item} reminders={openReminders(item)} onOpen={() => setParams({ device: item.id }, { replace: true })} />
          </li>
        ))}
      </ul>

      <Dialog open={Boolean(opened)} onOpenChange={close} keepOpen title={opened?.name ?? 'Thiết bị'} description={opened?.room}>
        {opened && <DeviceDetails key={opened.id} device={opened} reminders={openReminders(opened)} onRemoved={close} />}
      </Dialog>
    </>
  )
}
