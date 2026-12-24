import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { domainLabel } from '@/lib/format'
import { addDays, dateKey } from '@/lib/schedule'
import type { Domain, Voucher } from '@/lib/types'
import { useSaveVoucher } from './admin-queries'

const groups: Domain[] = ['Cleaning', 'Repair', 'Appliance']

export function VoucherForm({ voucher, onDone }: { voucher: Partial<Voucher>; onDone: () => void }) {
  const save = useSaveVoucher()
  const isNew = !voucher.code
  const [form, setForm] = useState({
    code: voucher.code ?? '', title: voucher.title ?? '', description: voucher.description ?? '', discount: String(voucher.discount ?? ''),
    minAmount: String(voucher.minAmount ?? 0), domain: voucher.domain ?? '', expiresAt: voucher.expiresAt ?? addDays(dateKey(), 30),
  })
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) => setForm({ ...form, [key]: event.target.value })

  return (
    <form
      className="space-y-4 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate({ ...form, isNew, code: form.code.trim().toUpperCase(), domain: form.domain as Voucher['domain'], discount: Number(form.discount), minAmount: Number(form.minAmount) }, {
          onSuccess: (saved) => {
            toast.success(`Đã lưu mã ${saved.code}`)
            onDone()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      {isNew && (
        <Field label="Mã" hint="4 đến 16 chữ cái không dấu hoặc chữ số.">
          {(control) => <input {...control} className="control uppercase" value={form.code} onChange={set('code')} pattern="[A-Za-z0-9]{4,16}" maxLength={16} autoComplete="off" required />}
        </Field>
      )}
      <Field label="Tên ưu đãi">{(control) => <input {...control} value={form.title} onChange={set('title')} maxLength={60} required />}</Field>
      <Field label="Mô tả (không bắt buộc)">{(control) => <input {...control} value={form.description} onChange={set('description')} maxLength={120} />}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Giảm (đồng)">{(control) => <input {...control} type="number" inputMode="numeric" min={1000} step={1000} value={form.discount} onChange={set('discount')} required />}</Field>
        <Field label="Lịch hẹn từ (đồng)">{(control) => <input {...control} type="number" inputMode="numeric" min={0} step={1000} value={form.minAmount} onChange={set('minAmount')} required />}</Field>
        <Field label="Nhóm dịch vụ">
          {(control) => <select {...control} value={form.domain} onChange={set('domain')}><option value="">Mọi dịch vụ</option>{groups.map((item) => <option key={item} value={item}>{domainLabel(item)}</option>)}</select>}
        </Field>
        <Field label="Hết hạn">{(control) => <input {...control} type="date" min={dateKey()} value={form.expiresAt} onChange={set('expiresAt')} required />}</Field>
      </div>
      <Button type="submit" loading={save.isPending} className="w-full">Lưu mã</Button>
    </form>
  )
}
