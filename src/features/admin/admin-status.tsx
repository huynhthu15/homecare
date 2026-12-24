import { Badge, StatusBadge } from '@/components/ui/badge'
import { statusInfo } from '@/lib/booking-status'

/** For the office a paid visit is not settled: a technician still has to accept it. */
export const adminLabel = (status: string) => (status === 'Đã thanh toán' ? 'Chờ nhận việc' : statusInfo(status).label)

export const AdminStatus = ({ status }: { status: string }) =>
  status === 'Đã thanh toán' ? <Badge tone="warning">{adminLabel(status)}</Badge> : <StatusBadge status={status} />
