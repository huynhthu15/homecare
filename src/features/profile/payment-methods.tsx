import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { maskCard } from '@/lib/format'
import { useSavePaymentMethod } from '@/lib/home-queries'
import type { Gateway, PaymentMethod } from '@/lib/types'
import { phoneProblem } from './profile-form'

/** The wallet is a phone number, the others are card or account numbers that must not be kept in full. */
const isWallet = (gateway: Gateway) => gateway.id === 'momo'

/** One account per online payment method offered at checkout, so what is saved here can be used there. */
export function PaymentMethods({ gateways, saved }: { gateways: Gateway[]; saved: PaymentMethod[] }) {
  const [editing, setEditing] = useState<Gateway | null>(null)
  const accountOf = (gateway: Gateway) => saved.find((item) => item.id === gateway.id)?.accountValue
  return (
    <>
      <ul className="divide-y divide-line">
        {gateways.filter((item) => !item.cash).map((item) => (
          <li key={item.id} className="flex items-center justify-between gap-3 py-3">
            <div className="min-w-0"><p className="font-semibold">{item.name}</p><p className="break-words text-sm text-muted">{accountOf(item) ?? 'Chưa lưu tài khoản'}</p></div>
            <Button variant="ghost" onClick={() => setEditing(item)} aria-label={`${accountOf(item) ? 'Sửa' : 'Thêm'} ${item.name}`}>{accountOf(item) ? 'Sửa' : 'Thêm'}</Button>
          </li>
        ))}
      </ul>
      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)} keepOpen title={editing?.name ?? ''} description={editing && !isWallet(editing) ? 'Chỉ bốn số cuối được lưu lại.' : undefined}>
        {editing && <AccountForm key={editing.id} gateway={editing} current={accountOf(editing)} onDone={() => setEditing(null)} />}
      </Dialog>
    </>
  )
}

function AccountForm({ gateway, current, onDone }: { gateway: Gateway; current?: string; onDone: () => void }) {
  const save = useSavePaymentMethod()
  const wallet = isWallet(gateway)
  const [value, setValue] = useState(wallet ? current ?? '' : '')
  const [attempted, setAttempted] = useState(false)
  const digits = value.replace(/\D/g, '').length
  const problem = wallet ? phoneProblem(value) : digits < 8 || digits > 19 ? 'Số thẻ hoặc tài khoản gồm 8 đến 19 chữ số.' : undefined

  const send = (accountValue: string, message: string) =>
    save.mutate({ id: gateway.id, accountValue }, {
      onSuccess: () => {
        toast.success(message)
        onDone()
      },
      onError: (error) => toast.error(errorMessage(error)),
    })

  return (
    <form
      className="space-y-4 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        setAttempted(true)
        if (!problem) send(wallet ? value.trim() : maskCard(value), 'Đã lưu tài khoản')
      }}
    >
      <Field label={wallet ? 'Số điện thoại ví' : 'Số thẻ hoặc tài khoản'} hint={current ? `Đang lưu: ${current}` : undefined} error={attempted ? problem : undefined}>
        {(control) => <input {...control} value={value} inputMode="numeric" maxLength={24} autoComplete="off" onChange={(event) => setValue(event.target.value)} required />}
      </Field>
      <div className="flex gap-2">
        <Button type="submit" loading={save.isPending} className="flex-1">Lưu</Button>
        {current && <Button variant="danger" disabled={save.isPending} onClick={() => send('', 'Đã xóa tài khoản')}>Xóa</Button>}
      </div>
    </form>
  )
}
