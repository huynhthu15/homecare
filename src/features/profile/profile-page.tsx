import { CreditCard, LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { notificationTopics, useNotificationPreferences } from '@/lib/notification-preferences'
import { usePaymentMethods, useProfile } from '@/lib/queries'
import { setSession } from '@/lib/session'
import { useTheme, type Theme } from '@/lib/theme'
import { PaymentMethods } from './payment-methods'
import { ProfileForm } from './profile-form'

const themes: { id: Theme; label: string }[] = [
  { id: 'system', label: 'Theo thiết bị' },
  { id: 'light', label: 'Sáng' },
  { id: 'dark', label: 'Tối' },
]

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Tài khoản" description="Thông tin liên hệ, thanh toán và tùy chọn hiển thị." />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card title="Thông tin cá nhân" description="Địa chỉ này được điền sẵn khi bạn đặt lịch.">
            <Loaded queries={[useProfile()]}>{(profile) => <ProfileForm profile={profile} />}</Loaded>
          </Card>
          <Card title="Phương thức đã lưu" action={<Link to="/payments" className={buttonClass('ghost', '-my-2')}><CreditCard size={18} aria-hidden />Giao dịch</Link>}>
            <Loaded queries={[usePaymentMethods()]}>{(methods) => <PaymentMethods methods={methods} />}</Loaded>
          </Card>
        </div>
        <div className="space-y-4">
          <Preferences />
          <Button variant="danger" className="w-full" onClick={() => setSession(null)}><LogOut size={18} aria-hidden />Đăng xuất</Button>
        </div>
      </div>
    </>
  )
}

function Preferences() {
  const { theme, setTheme } = useTheme()
  const { isEnabled, toggle } = useNotificationPreferences()
  return (
    <Card title="Tùy chọn" description="Chỉ áp dụng trên thiết bị này.">
      <div className="space-y-6">
        <ChoiceGroup legend="Giao diện" className="grid grid-cols-3 gap-2">
          {themes.map((item) => (
            <Choice key={item.id} name="theme" checked={theme === item.id} onChange={() => setTheme(item.id)} className="items-center justify-center text-center font-medium">
              {item.label}
            </Choice>
          ))}
        </ChoiceGroup>
        <ChoiceGroup legend="Thông báo trong ứng dụng" className="grid gap-2">
          {notificationTopics.map((item) => (
            <Choice key={item.id} type="checkbox" name="topic" checked={isEnabled(item.id)} onChange={() => toggle(item.id)} className="items-center justify-between gap-4">
              <span><span className="block font-semibold">{item.label}</span><span className="text-muted">{item.detail}</span></span>
              <span aria-hidden className="shrink-0 font-semibold">{isEnabled(item.id) ? 'Bật' : 'Tắt'}</span>
            </Choice>
          ))}
        </ChoiceGroup>
      </div>
    </Card>
  )
}
