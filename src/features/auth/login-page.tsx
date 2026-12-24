import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Field } from '@/components/ui/field'
import { DemoEntry } from '@/demo/demo-entry'
import { isDemo } from '@/demo/demo-mode'
import { errorMessage } from '@/lib/api'
import { useSingleMutation } from '@/lib/use-single-mutation'
import { AuthLayout } from './auth-layout'
import { PasswordField } from './password-field'
import { signIn } from './sign-in'

export default function LoginPage() {
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [helpOpen, setHelpOpen] = useState(false)
  const { state } = useLocation()
  const from = (state as { from?: string } | null)?.from ?? ''
  const booking = /^\/book(\?|$)/.test(from)
  const login = useSingleMutation({ mutationFn: () => signIn(identifier, password) })

  return (
    <AuthLayout title="Đăng nhập" description={booking ? `Đăng nhập hoặc tạo tài khoản để đặt lịch.${from.includes('service=') ? ' Dịch vụ bạn chọn được giữ lại.' : ''}` : 'Dùng email khách hàng hoặc mã kỹ thuật viên.'}>
      {isDemo && <div className="mt-8"><DemoEntry /></div>}
      <form
        className="mt-8 space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          login.mutate()
        }}
      >
        <Field label="Email hoặc mã kỹ thuật viên">
          {(control) => (
            <input {...control} value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" autoCapitalize="none" required />
          )}
        </Field>
        <PasswordField label="Mật khẩu" value={password} onChange={setPassword} autoComplete="current-password" />
        {login.isError && (
          <p role="alert" className="rounded-control bg-danger-soft p-3 text-sm font-medium text-danger">{errorMessage(login.error)}</p>
        )}
        <Button type="submit" loading={login.isPending} className="h-12 w-full !text-base">Đăng nhập</Button>
      </form>
      <Button variant="ghost" className="mt-2 w-full" onClick={() => setHelpOpen(true)}>Quên mật khẩu?</Button>
      {booking && <Link to="/register" state={state} className={buttonClass('secondary', 'mt-2 h-12 w-full !text-base')}>Tạo tài khoản mới</Link>}
      <p hidden={booking} className="mt-6 text-center text-sm text-muted">
        Chưa có tài khoản?{' '}
        <Link to="/register" state={state} className="font-semibold text-primary underline underline-offset-4">Đăng ký</Link>
      </p>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen} title="Lấy lại mật khẩu">
        <p className="p-4 leading-7">
          HomeCare chưa hỗ trợ tự đặt lại mật khẩu. Khách hàng vui lòng liên hệ bộ phận hỗ trợ, kỹ thuật viên liên hệ người điều phối để được cấp lại.
        </p>
      </Dialog>
    </AuthLayout>
  )
}
