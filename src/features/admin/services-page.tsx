import { Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { PageHeader } from '@/components/ui/page-header'
import { RatingValue } from '@/components/ui/rating'
import { Loaded } from '@/components/ui/states'
import { Table } from '@/components/ui/table'
import { errorMessage } from '@/lib/api'
import { domainLabel, formatCurrency } from '@/lib/format'
import type { Service } from '@/lib/types'
import { useAdminServices, useSaveService } from './admin-queries'
import { ServiceForm } from './service-form'

const groups = ['Cleaning', 'Repair', 'Appliance']

export default function AdminServicesPage() {
  const [editing, setEditing] = useState<Partial<Service> | null>(null)
  const close = () => setEditing(null)
  return (
    <>
      <PageHeader title="Dịch vụ" description="Giá ở đây chưa gồm phí nền tảng, phí chẩn đoán và bảo hành." action={<Button onClick={() => setEditing({})}><Plus size={18} aria-hidden />Thêm dịch vụ</Button>} />
      <Loaded queries={[useAdminServices()]}>
        {(services) => (
          <div className="space-y-4">
            {groups.map((group) => <Group key={group} title={domainLabel(group)} services={services.filter((item) => item.domain === group)} onEdit={setEditing} />)}
          </div>
        )}
      </Loaded>
      <Dialog open={Boolean(editing)} onOpenChange={close} keepOpen title={editing?.id ? 'Sửa dịch vụ' : 'Thêm dịch vụ'}>
        {editing && <ServiceForm service={editing} onDone={close} />}
      </Dialog>
    </>
  )
}

function Group({ title, services, onEdit }: { title: string; services: Service[]; onEdit: (service: Service) => void }) {
  const save = useSaveService()
  const toggle = (item: Service) =>
    save.mutate({ id: item.id, active: item.active === false }, {
      onSuccess: () => toast.success(item.active === false ? `Đã mở lại ${item.title}` : `Đã tạm ngừng ${item.title}`),
      onError: (error) => toast.error(errorMessage(error)),
    })

  return (
    <Card title={title}>
      <Table
        label={`Dịch vụ nhóm ${title.toLowerCase()}`}
        rows={services}
        rowKey={(item) => item.id}
        columns={[
          { key: 'title', title: 'Dịch vụ', width: 'lg:w-[32%]', cell: (item) => <><span className="font-semibold">{item.title}</span>{item.active === false && <span className="mt-1 block"><Badge>Tạm ngừng</Badge></span>}</> },
          { key: 'duration', title: 'Thời lượng', width: 'lg:w-[16%]', cell: (item) => item.duration },
          { key: 'rating', title: 'Đánh giá', width: 'lg:w-[18%]', cell: (item) => <RatingValue value={item.rating} count={item.ratingCount} /> },
          { key: 'price', title: 'Giá', width: 'lg:w-[14%]', right: true, cell: (item) => formatCurrency(item.price) },
          {
            key: 'actions', title: 'Thao tác', width: 'lg:w-[20%]', right: true, cell: (item) => (
              <span className="inline-flex">
                <Button variant="ghost" onClick={() => onEdit(item)} aria-label={`Sửa ${item.title}`}>Sửa</Button>
                <Button variant="ghost" disabled={save.isPending} onClick={() => toggle(item)} aria-label={`${item.active === false ? 'Mở lại' : 'Tạm ngừng'} ${item.title}`}>{item.active === false ? 'Mở lại' : 'Tạm ngừng'}</Button>
              </span>
            ),
          },
        ]}
      />
    </Card>
  )
}
