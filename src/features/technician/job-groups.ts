import { isFinished, statusInfo } from '@/lib/booking-status'
import { dateKey } from '@/lib/schedule'
import type { TechnicianJob } from '@/lib/visit-types'

export interface JobGroups {
  overdue: TechnicianJob[]
  today: TechnicianJob[]
  upcoming: TechnicianJob[]
  finished: TechnicianJob[]
}

export function groupJobs(jobs: TechnicianJob[], now = new Date()): JobGroups {
  const today = dateKey(now)
  const groups: JobGroups = { overdue: [], today: [], upcoming: [], finished: [] }

  for (const job of jobs) {
    const day = job.scheduledAt ? dateKey(new Date(job.scheduledAt)) : null
    if (isFinished(job.status)) groups.finished.push(job)
    // Work already under way belongs to today, whichever day it was booked for.
    else if (day === today || statusInfo(job.status).step >= 2) groups.today.push(job)
    else if (day && day < today) groups.overdue.push(job)
    else groups.upcoming.push(job)
  }

  const time = (job: TechnicianJob) => job.scheduledAt ?? '9999'
  for (const list of [groups.overdue, groups.today, groups.upcoming]) list.sort((a, b) => time(a).localeCompare(time(b)))
  groups.finished.sort((a, b) => (b.scheduledAt ?? '').localeCompare(a.scheduledAt ?? ''))
  return groups
}

const steps: Record<string, { status: string; label: string }> = {
  'Chờ nhận': { status: 'Đã nhận', label: 'Nhận việc' },
  'Đã nhận': { status: 'Đang di chuyển', label: 'Bắt đầu di chuyển' },
  'Đang di chuyển': { status: 'Đang thực hiện', label: 'Đã đến nơi, bắt đầu làm' },
}

/** The only move that makes sense from here; finishing is done by sending the report. */
export const nextStep = (status: string) => steps[status]
