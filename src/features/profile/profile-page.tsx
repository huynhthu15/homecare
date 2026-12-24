import { LogOut, MapPinHouse } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button, buttonClass } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { SwitchRow } from '@/components/ui/switch-row'
import { notificationTopics, useNotificationPreferences } from '@/lib/notification-preferences'
import { useGateways, usePaymentMethods, useProfile } from '@/lib/queries'
import { signOut } from '@/lib/session'
import { useTheme, type Theme } from '@/lib/theme'
import { PasswordForm } from './password-form'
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
      <PageHeader title="Tài khoản" />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card title="Thông tin cá nhân">
            <Loaded queries={[useProfile()]}>{(profile) => <ProfileForm profile={profile} />}</Loaded>
          </Card>
          <Card title="Địa chỉ" action={<Link to="/addresses" className={buttonClass('ghost', '-my-2')}><MapPinHouse size={18} aria-hidden />Sổ địa chỉ</Link>}>
            <Loaded queries={[useProfile()]}>{(profile) => <p className="text-sm">{profile.address || 'Chưa có địa chỉ. Thêm một địa chỉ để không phải nhập lại khi đặt lịch.'}</p>}</Loaded>
          </Card>
          <Card title="Tài khoản thanh toán" description="Được chọn sẵn khi bạn thanh toán.">
            <Loaded queries={[useGateways(), usePaymentMethods()]}>{(gateways, saved) => <PaymentMethods gateways={gateways} saved={saved} />}</Loaded>
          </Card>
        </div>
        <div className="space-y-4">
          <Preferences />
          <Card title="Mật khẩu"><PasswordForm /></Card>
          <Button variant="danger" className="w-full" onClick={() => signOut()}><LogOut size={18} aria-hidden />Đăng xuất</Button>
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
        <ChoiceGroup legend="Thông báo trong ứng dụng" className="divide-y divide-line">
          {notificationTopics.map((item) => (
            <SwitchRow key={item.id} label={item.label} detail={item.detail} checked={isEnabled(item.id)} onChange={() => toggle(item.id)} />
          ))}
        </ChoiceGroup>
      </div>
    </Card>
  )
}
