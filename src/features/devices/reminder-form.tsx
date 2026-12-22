import { BellPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { useCreateReminder } from '@/lib/queries'
import { addDays, dateKey } from '@/lib/schedule'
import type { Device } from '@/lib/types'

const kinds = [
  { title: 'Bảo trì định kỳ', type: 'Bảo trì', domain: 'Appliance' },
  { title: 'Vệ sinh định kỳ', type: 'Vệ sinh định kỳ', domain: 'Cleaning' },
  { title: 'Kiểm tra lỗi', type: 'Kiểm tra kỹ thuật', domain: 'Repair' },
]

export function ReminderForm({ device }: { device: Device }) {
  const create = useCreateReminder()
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(kinds[0]!.title)
  const [dueDate, setDueDate] = useState(() => addDays(dateKey(), 30))

  if (!open) return <Button variant="secondary" className="mt-2 w-full" onClick={() => setOpen(true)}><BellPlus size={18} aria-hidden />Thêm nhắc việc</Button>

  return (
    <form
      className="mt-3 space-y-4 rounded-control bg-subtle p-4"
      onSubmit={(event) => {
        event.preventDefault()
        const kind = kinds.find((item) => item.title === title)!
        create.mutate({ ...kind, dueDate, deviceId: device.id, deviceName: device.name }, {
          onSuccess: () => {
            toast.success('Đã thêm nhắc việc')
            setOpen(false)
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      <Field label="Việc cần làm">
        {(control) => <select {...control} value={title} onChange={(event) => setTitle(event.target.value)}>{kinds.map((item) => <option key={item.title}>{item.title}</option>)}</select>}
      </Field>
      <Field label="Ngày thực hiện">
        {(control) => <input {...control} type="date" min={dateKey()} value={dueDate} onChange={(event) => setDueDate(event.target.value)} required />}
      </Field>
      <Button type="submit" loading={create.isPending} className="w-full">Lưu nhắc việc</Button>
    </form>
  )
}
