import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { useSaveProfile } from '@/lib/queries'
import { getSession, setSession } from '@/lib/session'
import type { Profile } from '@/lib/types'

const fields = [
  { key: 'name', label: 'Họ và tên', type: 'text', autoComplete: 'name', required: true },
  { key: 'phone', label: 'Số điện thoại', type: 'tel', autoComplete: 'tel', required: false, pattern: '[0-9+ .\\-]{8,15}', title: 'Số điện thoại gồm 8 đến 15 chữ số' },
] as const

export function ProfileForm({ profile }: { profile: Profile }) {
  const save = useSaveProfile()
  const [form, setForm] = useState({ name: profile.name, phone: profile.phone ?? '', address: profile.address ?? '' })
  const changed = ([...fields.map(({ key }) => key), 'address'] as const).some((key) => form[key] !== (profile[key] ?? ''))

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        save.mutate(form, {
          onSuccess: (saved) => {
            // Show what was stored: blank names are refused and extra spaces removed.
            setForm({ name: saved.name, phone: saved.phone ?? '', address: saved.address ?? '' })
            const session = getSession()
            if (session) setSession({ ...session, name: saved.name })
            toast.success('Đã lưu thông tin')
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      {fields.map(({ key, label, ...input }) => (
        <Field key={key} label={label}>
          {(control) => <input {...control} {...input} value={form[key]} onChange={(event) => setForm({ ...form, [key]: event.target.value })} />}
        </Field>
      ))}
      <Field label="Địa chỉ">
        {(control) => (
          <textarea {...control} rows={2} className="control h-auto resize-none py-3" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value.replace(/\n/g, ' ') })} autoComplete="street-address" />
        )}
      </Field>
      <Field label="Email" hint="Email dùng để đăng nhập nên không đổi được tại đây.">
        {(control) => <input {...control} className="control bg-subtle" value={profile.email} readOnly />}
      </Field>
      <Button type="submit" loading={save.isPending} disabled={!changed} className="w-full sm:w-auto">Lưu thay đổi</Button>
    </form>
  )
}
