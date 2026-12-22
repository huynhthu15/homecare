import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import {
  useBookingOptions, useDevices, useProfile, useReminders, useRepairOptions, useServices, useTechnicians,
} from '@/lib/queries'
import { Wizard } from './wizard'

export default function BookingWizardPage() {
  return (
    <>
      <PageHeader title="Đặt lịch" description="Giá hiển thị trong suốt quá trình, bạn chỉ xác nhận ở bước cuối." />
      <Loaded
        queries={[useServices(), useBookingOptions(), useRepairOptions(), useTechnicians(), useProfile(), useDevices(), useReminders()]}
      >
        {(services, options, repair, technicians, profile, devices, reminders) => (
          <Wizard
            catalogue={{ services: services.filter((item) => item.domain !== 'Tracking'), options, repair, technicians }}
            address={profile.address ?? ''}
            devices={devices}
            reminders={reminders}
          />
        )}
      </Loaded>
    </>
  )
}
