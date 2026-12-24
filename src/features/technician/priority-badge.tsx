import { Badge } from '@/components/ui/badge'
import type { TechnicianJob } from '@/lib/visit-types'

/** Urgent work and free warranty visits stand out; ordinary jobs carry no label. */
export function PriorityBadge({ job }: { job: TechnicianJob }) {
  if (job.warranty) return <Badge tone="neutral">Bảo hành</Badge>
  if (!job.priority || job.priority === 'Tiêu chuẩn') return null
  return <Badge tone="danger">{job.priority}</Badge>
}
