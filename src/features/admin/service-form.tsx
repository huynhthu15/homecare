import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { domainLabel } from '@/lib/format'
import type { Domain, Service } from '@/lib/types'
import { useSaveService } from './admin-queries'

const groups: Domain[] = ['Cleaning', 'Repair', 'Appliance']

export function ServiceForm({ service, onDone }: { service: Partial<Service>; onDone: () => void }) {
  const save = useSaveService()
  const [form, setForm] = useState({
    domain: service.domain ?? 'Cleaning', title: service.title ?? '', description: service.description ?? '',
    price: String(service.price ?? ''), minutes: String(Number.parseInt(service.duration ?? '60', 10)),
  })
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value })

  return (
    <form
      className="space-y-4 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate({ id: service.id, ...form, price: Number(form.price), minutes: Number(form.minutes) }, {
          onSuccess: (saved) => {
            toast.success(`Đã lưu ${saved.title}`)
            onDone()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      {!service.id && (
        <Field label="Nhóm">
          {(control) => <select {...control} value={form.domain} onChange={set('domain')}>{groups.map((item) => <option key={item} value={item}>{domainLabel(item)}</option>)}</select>}
        </Field>
      )}
      <Field label="Tên dịch vụ">{(control) => <input {...control} value={form.title} onChange={set('title')} maxLength={60} required />}</Field>
      <Field label="Mô tả ngắn">{(control) => <input {...control} value={form.description} onChange={set('description')} maxLength={120} required />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Giá (đồng)">{(control) => <input {...control} type="number" inputMode="numeric" min={10000} max={100000000} step={1000} value={form.price} onChange={set('price')} required />}</Field>
        <Field label="Thời lượng (phút)">{(control) => <input {...control} type="number" inputMode="numeric" min={15} max={480} step={5} value={form.minutes} onChange={set('minutes')} required />}</Field>
      </div>
      <Button type="submit" loading={save.isPending} className="w-full">Lưu dịch vụ</Button>
    </form>
  )
}
