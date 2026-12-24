import { ArrowLeft, MapPinHouse, Plus } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState, Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { useRemoveAddress, useSaveAddress } from '@/lib/home-queries'
import { useAddresses } from '@/lib/queries'
import type { Address } from '@/lib/types'

export default function AddressesPage() {
  const [editing, setEditing] = useState<Partial<Address> | null>(null)
  const add = <Button onClick={() => setEditing({})}><Plus size={18} aria-hidden />Thêm địa chỉ</Button>
  return (
    <>
      <Link to="/profile" className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Tài khoản</Link>
      <PageHeader title="Sổ địa chỉ" description="Địa chỉ mặc định được điền sẵn khi bạn đặt lịch." action={add} />
      <Loaded queries={[useAddresses()]}>
        {(addresses) => addresses.length === 0
          ? <Card><EmptyState icon={MapPinHouse} title="Chưa có địa chỉ nào" /></Card>
          : <ul className="grid gap-4 sm:grid-cols-2">{addresses.map((item) => <li key={item.id}><AddressCard item={item} onEdit={() => setEditing(item)} /></li>)}</ul>}
      </Loaded>
      <Dialog open={Boolean(editing)} onOpenChange={() => setEditing(null)} keepOpen title={editing?.id ? 'Sửa địa chỉ' : 'Thêm địa chỉ'}>
        {editing && <AddressForm address={editing} onDone={() => setEditing(null)} />}
      </Dialog>
    </>
  )
}

function AddressCard({ item, onEdit }: { item: Address; onEdit: () => void }) {
  const save = useSaveAddress()
  const remove = useRemoveAddress()
  const [asking, setAsking] = useState(false)
  const onError = (error: unknown) => toast.error(errorMessage(error))
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-semibold [overflow-wrap:anywhere]">{item.label}</h2>
        {item.isDefault && <Badge tone="info">Mặc định</Badge>}
      </div>
      <p className="mt-1 text-sm text-muted [overflow-wrap:anywhere]">{item.address}</p>
      <div className="-ml-4 mt-auto flex flex-wrap pt-3">
        <Button variant="ghost" onClick={onEdit} aria-label={`Sửa ${item.label}`}>Sửa</Button>
        {!item.isDefault && (
          <Button variant="ghost" loading={save.isPending} aria-label={`Đặt ${item.label} làm mặc định`} onClick={() => save.mutate({ id: item.id, isDefault: true }, { onError })}>Đặt làm mặc định</Button>
        )}
        <Button variant="ghost" className="!text-danger" aria-label={`Xóa ${item.label}`} onClick={() => setAsking(true)}>Xóa</Button>
      </div>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title={`Xóa ${item.label}?`}
        description={item.address}
        confirm="Xóa"
        loading={remove.isPending}
        onConfirm={() => remove.mutate(item.id, { onSuccess: () => toast.success(`Đã xóa ${item.label}`), onError })}
      />
    </Card>
  )
}

function AddressForm({ address, onDone }: { address: Partial<Address>; onDone: () => void }) {
  const save = useSaveAddress()
  const [form, setForm] = useState({ label: address.label ?? '', address: address.address ?? '' })
  return (
    <form
      className="space-y-4 p-4"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate({ id: address.id, ...form }, {
          onSuccess: () => {
            toast.success('Đã lưu địa chỉ')
            onDone()
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      <Field label="Tên gợi nhớ">
        {(control) => <input {...control} value={form.label} maxLength={40} placeholder="Ví dụ: Nhà, Công ty" onChange={(event) => setForm({ ...form, label: event.target.value })} required />}
      </Field>
      <Field label="Địa chỉ">
        {(control) => <textarea {...control} rows={2} maxLength={200} className="control h-auto resize-none py-3" value={form.address} autoComplete="street-address" onChange={(event) => setForm({ ...form, address: event.target.value.replace(/\n/g, ' ') })} required />}
      </Field>
      <Button type="submit" loading={save.isPending} className="w-full">Lưu địa chỉ</Button>
    </form>
  )
}
