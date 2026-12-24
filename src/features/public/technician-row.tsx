import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { RatingValue } from '@/components/ui/rating'
import type { TechnicianOption } from '@/lib/types'

export const TechnicianRow = ({ technician }: { technician: TechnicianOption }) => (
  <Link to={`/technicians/${encodeURIComponent(technician.id)}`} className="flex items-center gap-3 rounded-control py-3 transition-colors hover:bg-subtle">
    <Avatar name={technician.name} className="size-12" />
    <span className="min-w-0 flex-1">
      <span className="block font-semibold">{technician.name}</span>
      <span className="block text-sm text-muted">{technician.specialty}</span>
      <RatingValue value={technician.rating} count={technician.ratingCount} className="mt-0.5 text-sm" />
    </span>
    <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
  </Link>
)
