import { expect, it } from 'vitest'
import type { TechnicianJob } from '@/lib/visit-types'
import { groupJobs, nextStep } from './job-groups'

const now = new Date('2026-12-22T03:00:00Z')
const job = (id: string, status: string, scheduledAt: string | null) => ({ id, status, scheduledAt }) as TechnicianJob
const ids = (jobs: TechnicianJob[]) => jobs.map((item) => item.id)

it('groups jobs by day, keeping work under way in today', () => {
  const groups = groupJobs([
    job('late', 'Đã nhận', '2026-12-21T03:00:00Z'), job('pm', 'Đã nhận', '2026-12-22T08:00:00Z'),
    job('am', 'Chờ nhận', '2026-12-22T01:00:00Z'), job('next', 'Chờ nhận', '2026-12-23T03:00:00Z'),
    job('undated', 'Chờ nhận', null), job('running', 'Đang thực hiện', '2026-12-20T03:00:00Z'),
    job('done', 'Hoàn thành', '2026-12-22T03:00:00Z'), job('declined', 'Từ chối', '2026-12-22T03:00:00Z'),
  ], now)
  expect(ids(groups.overdue)).toEqual(['late'])
  expect(ids(groups.today)).toEqual(['running', 'am', 'pm'])
  expect(ids(groups.upcoming)).toEqual(['next', 'undated'])
  expect(ids(groups.finished).sort()).toEqual(['declined', 'done'])
})

it('offers one step at a time and leaves finishing to the report', () => {
  expect(nextStep('Chờ nhận')?.status).toBe('Đã nhận')
  expect(nextStep('Đang thực hiện')).toBeUndefined()
})
