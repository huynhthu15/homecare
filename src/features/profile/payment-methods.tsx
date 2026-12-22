import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { maskCard } from '@/lib/format'
import { useSavePaymentMethod } from '@/lib/queries'
import type { PaymentMethod } from '@/lib/types'

export function PaymentMethods({ methods }: { methods: PaymentMethod[] }) {
  const [editing, setEditing] = useState<PaymentMethod | null>(null)
  return (
    <>
      <ul className="divide-y divide-line">
        {methods.map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="font-semibold">{item.name}</p><p className="break-words text-sm text-muted">{item.detail}</p></div>
            {item.id !== 'cash' && <Button variant="ghost" onClick={() => setEditing(item)} aria-label={`Sửa ${item.name}`}>Sửa</Button>}
          </li>
        ))}
      </ul>
      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)} title={editing?.name ?? ''} description="Thẻ chỉ được lưu bốn số cuối.">
        {editing && <MethodForm key={editing.id} method={editing} onDone={() => setEditing(null)} />}
      </Dialog>
    </>
  )
}

function MethodForm({ method, onDone }: { method: PaymentMethod; onDone: () => void }) {
  const save = useSavePaymentMethod()
  const [form, setForm] = useState({ provider: method.provider, accountValue: method.accountValue })
  return (
    <form
      className="space-y-4 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        const accountValue = method.id === 'card' ? maskCard(form.accountValue) : form.accountValue
        save.mutate({ id: method.id, provider: form.provider, accountValue }, {
          onSuccess: () => {
            toast.success('Đã lưu phương thức')
            onDone()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      <Field label="Nhà cung cấp">
        {(control) => <input {...control} value={form.provider} onChange={(event) => setForm({ ...form, provider: event.target.value })} required />}
      </Field>
      <Field label="Tài khoản" hint="Ví dụ: **** 2486">
        {(control) => <input {...control} value={form.accountValue} onChange={(event) => setForm({ ...form, accountValue: event.target.value })} required />}
      </Field>
      <Button type="submit" loading={save.isPending} className="w-full">Lưu</Button>
    </form>
  )
}
