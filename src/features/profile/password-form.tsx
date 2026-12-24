import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { PasswordField } from '@/features/auth/password-field'
import { keepsPassword } from '@/demo/demo-mode'
import { errorMessage } from '@/lib/api'
import { useChangePassword } from '@/lib/home-queries'
import { useSession } from '@/lib/session'

const MIN_PASSWORD = 6

export function PasswordForm() {
  const change = useChangePassword()
  const [form, setForm] = useState({ current: '', next: '' })
  const [attempted, setAttempted] = useState(false)
  const fixed = keepsPassword(useSession())
  const problem = form.next.length < MIN_PASSWORD
    ? `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.`
    : form.next === form.current ? 'Mật khẩu mới phải khác mật khẩu hiện tại.' : undefined

  if (fixed) return <p className="text-sm text-muted">Tài khoản mẫu của bản demo giữ nguyên mật khẩu. Đăng ký một tài khoản mới để thử đổi.</p>

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault()
        setAttempted(true)
        if (problem) return
        change.mutate(form, {
          onSuccess: () => {
            toast.success('Đã đổi mật khẩu')
            setForm({ current: '', next: '' })
            setAttempted(false)
          },
          onError: (error) => toast.error(errorMessage(error)),
        })
      }}
    >
      <PasswordField label="Mật khẩu hiện tại" value={form.current} onChange={(current) => setForm({ ...form, current })} autoComplete="current-password" />
      <PasswordField label="Mật khẩu mới" value={form.next} onChange={(next) => setForm({ ...form, next })} autoComplete="new-password" hint={`Ít nhất ${MIN_PASSWORD} ký tự.`} error={attempted ? problem : undefined} />
      <Button type="submit" variant="secondary" loading={change.isPending}>Đổi mật khẩu</Button>
    </form>
  )
}
