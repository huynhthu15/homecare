import { Award } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import type { TechnicianProfile } from '@/lib/types'
import { useTechnicianProfile } from './technician-queries'

export default function TechnicianProfilePage() {
  return (
    <>
      <PageHeader title="Hồ sơ" />
      <Loaded queries={[useTechnicianProfile()]}>{(profile) => <ProfileDetails profile={profile} />}</Loaded>
    </>
  )
}

function ProfileDetails({ profile }: { profile: TechnicianProfile }) {
  const rows = [
    ['Mã kỹ thuật viên', profile.code],
    ['Số điện thoại', profile.phone],
    ['Email', profile.email],
    ['Khu vực', profile.area],
    ['Kinh nghiệm', profile.experience],
  ]
  return (
    <div className="grid items-start gap-4 md:grid-cols-2">
      <Card>
        <div className="flex items-center gap-4">
          <Avatar name={profile.name} className="size-16 !text-xl" />
          <div><h2 className="text-xl font-bold">{profile.name}</h2><p className="text-sm text-muted">{profile.role}</p></div>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          {rows.map(([label, value]) => <div key={label}><dt className="text-muted">{label}</dt><dd className="font-medium">{value}</dd></div>)}
        </dl>
      </Card>
      <div className="space-y-4">
        <Card title="Đánh giá" description={`${profile.rating}/5 sau ${profile.completedJobs.toLocaleString('vi-VN')} công việc`}>
          <ul className="space-y-3">
            {profile.reviews.map((item) => <li key={item} className="border-l-4 border-primary pl-3 text-sm">{item}</li>)}
          </ul>
        </Card>
        <Card title="Chứng chỉ">
          <ul className="space-y-3">
            {profile.certificates.map((item) => <li key={item} className="flex gap-2 text-sm font-medium"><Award size={18} className="shrink-0 text-primary" aria-hidden />{item}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  )
}
