import { BellPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { useCreateReminder } from '@/lib/home-queries'
import { addDays, dateKey } from '@/lib/schedule'
import type { Device } from '@/lib/types'
import { repeatText } from './reminder-actions'

const kinds = [
  { title: 'Bảo trì định kỳ', type: 'Bảo trì', domain: 'Appliance' },
  { title: 'Vệ sinh định kỳ', type: 'Vệ sinh định kỳ', domain: 'Cleaning' },
  { title: 'Kiểm tra lỗi', type: 'Kiểm tra kỹ thuật', domain: 'Repair' },
]
const intervals = [0, 1, 3, 6, 12]

/** For one device, or with a choice of devices on the maintenance page. */
export function ReminderForm({ device, devices = [], onDone }: { device?: Device; devices?: Device[]; onDone?: () => void }) {
  const create = useCreateReminder()
  const [open, setOpen] = useState(!device)
  const [title, setTitle] = useState(kinds[0]!.title)
  const [dueDate, setDueDate] = useState(() => addDays(dateKey(), 30))
  const [repeatMonths, setRepeat] = useState(3)
  const [deviceId, setDeviceId] = useState(devices[0]?.id ?? '')
  const target = device ?? devices.find((item) => item.id === deviceId)

  if (!open) return <Button variant="secondary" className="mt-2 w-full" onClick={() => setOpen(true)}><BellPlus size={18} aria-hidden />Thêm nhắc việc</Button>

  return (
    <form
      className={device ? 'mt-3 space-y-4 rounded-control bg-subtle p-4' : 'space-y-4 p-4'}
      onSubmit={(event) => {
        event.preventDefault()
        const kind = kinds.find((item) => item.title === title)!
        create.mutate({ ...kind, dueDate, repeatMonths, deviceId: target?.id, deviceName: target?.name }, {
          onSuccess: () => {
            toast.success('Đã thêm nhắc việc')
            setOpen(false)
            onDone?.()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      {!device && (
        <Field label="Thiết bị">
          {(control) => <select {...control} value={deviceId} onChange={(event) => setDeviceId(event.target.value)}>{devices.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select>}
        </Field>
      )}
      <Field label="Việc cần làm">
        {(control) => <select {...control} value={title} onChange={(event) => setTitle(event.target.value)}>{kinds.map((item) => <option key={item.title}>{item.title}</option>)}</select>}
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Ngày thực hiện">
          {(control) => <input {...control} type="date" min={dateKey()} max={addDays(dateKey(), 730)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} required />}
        </Field>
        <Field label="Lặp lại">
          {(control) => <select {...control} value={repeatMonths} onChange={(event) => setRepeat(Number(event.target.value))}>{intervals.map((item) => <option key={item} value={item}>{repeatText(item)}</option>)}</select>}
        </Field>
      </div>
      <Button type="submit" loading={create.isPending} className="w-full">Lưu nhắc việc</Button>
    </form>
  )
}
