import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import { useSingleMutation } from '@/lib/use-single-mutation'
import { AuthLayout } from './auth-layout'
import { PasswordField } from './password-field'
import { register } from './sign-in'

const MIN_PASSWORD = 6

export default function RegisterPage() {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [submitted, setSubmitted] = useState(false)
  const { state } = useLocation()
  const create = useSingleMutation({ mutationFn: () => register(form) })
  const tooShort = form.password.length < MIN_PASSWORD

  return (
    <AuthLayout title="Tạo tài khoản" description="Dành cho khách hàng. Kỹ thuật viên được HomeCare cấp mã riêng.">
      <form
        className="mt-8 space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          setSubmitted(true)
          if (!tooShort) create.mutate()
        }}
      >
        <Field label="Họ và tên">
          {(control) => <input {...control} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} autoComplete="name" required />}
        </Field>
        <Field label="Email">
          {(control) => <input {...control} type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} autoComplete="email" required />}
        </Field>
        <PasswordField
          label="Mật khẩu"
          value={form.password}
          onChange={(password) => setForm({ ...form, password })}
          autoComplete="new-password"
          hint={`Ít nhất ${MIN_PASSWORD} ký tự.`}
          error={submitted && tooShort ? `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự.` : undefined}
        />
        {create.isError && (
          <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm font-medium text-danger">{errorMessage(create.error)}</p>
        )}
        <Button type="submit" loading={create.isPending} className="h-12 w-full !text-base">Tạo tài khoản</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Đã có tài khoản?{' '}
        <Link to="/login" state={state} className="font-semibold text-primary underline underline-offset-4">Đăng nhập</Link>
      </p>
    </AuthLayout>
  )
}
