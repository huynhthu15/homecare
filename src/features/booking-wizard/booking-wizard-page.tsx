import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import {
  useBookingOptions, useDevices, useProfile, useReminders, useRepairOptions, useServices, useTechnicians,
} from '@/lib/queries'
import { originOf } from './draft'
import { Wizard } from './wizard'

export default function BookingWizardPage() {
  const [params] = useSearchParams()
  return (
    <>
      <PageHeader title="Đặt lịch" description="Giá hiển thị trong suốt quá trình, bạn chỉ xác nhận ở bước cuối." />
      <Loaded
        queries={[useServices(), useBookingOptions(), useRepairOptions(), useTechnicians(), useProfile(), useDevices(), useReminders()]}
      >
        {(services, options, repair, technicians, profile, devices, reminders) => (
          // A new key starts over when quick search picks another service while this page is open.
          <Wizard
            key={originOf(params)}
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
