import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { useSaveProfile } from '@/lib/home-queries'
import { getSession, setSession } from '@/lib/session'
import type { Profile } from '@/lib/types'

/** Digits with the separators people type; the count of digits is what matters. */
export const phoneProblem = (phone: string) => {
  const text = phone.trim()
  const digits = text.replace(/\D/g, '').length
  return text && (!/^\+?[\d .-]+$/.test(text) || digits < 9 || digits > 12) ? 'Số điện thoại gồm 9 đến 12 chữ số.' : undefined
}

export function ProfileForm({ profile }: { profile: Profile }) {
  const save = useSaveProfile()
  const [form, setForm] = useState({ name: profile.name, phone: profile.phone ?? '' })
  const [attempted, setAttempted] = useState(false)
  const changed = form.name !== profile.name || form.phone !== (profile.phone ?? '')
  const problem = phoneProblem(form.phone)

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setAttempted(true)
        if (problem) return
        save.mutate(form, {
          onSuccess: (saved) => {
            // Show what was stored: blank names are refused and extra spaces removed.
            setForm({ name: saved.name, phone: saved.phone ?? '' })
            setAttempted(false)
            const session = getSession()
            if (session) setSession({ ...session, name: saved.name })
            toast.success('Đã lưu thông tin')
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      <Field label="Họ và tên">
        {(control) => <input {...control} value={form.name} maxLength={60} autoComplete="name" required onChange={(event) => setForm({ ...form, name: event.target.value })} />}
      </Field>
      <Field label="Số điện thoại" error={attempted ? problem : undefined}>
        {(control) => <input {...control} type="tel" value={form.phone} maxLength={20} autoComplete="tel" onChange={(event) => setForm({ ...form, phone: event.target.value })} />}
      </Field>
      <Field label="Email" hint="Email dùng để đăng nhập nên không đổi được tại đây.">
        {(control) => <input {...control} className="control bg-subtle" value={profile.email} readOnly />}
      </Field>
      <Button type="submit" loading={save.isPending} disabled={!changed} className="w-full sm:w-auto">Lưu thay đổi</Button>
    </form>
  )
}
