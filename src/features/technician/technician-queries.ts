import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'
import type { TechnicianProfile } from '@/lib/types'
import { useSingleMutation } from '@/lib/use-single-mutation'
import type { TechnicianJob } from '@/lib/visit-types'

const JOBS = ['/technician/jobs']

export const useJobs = () =>
  useQuery({ queryKey: JOBS, queryFn: () => api<TechnicianJob[]>('/technician/jobs'), refetchInterval: 30_000 })

export const useTechnicianProfile = () =>
  useQuery({
    queryKey: ['/technician/me'],
    queryFn: () => api<{ technician: TechnicianProfile }>('/technician/me'),
    select: (data) => data.technician,
  })

/** Refreshes after a refusal too: it usually means the job changed on another device. */
function useJobMutation<TBody>(send: (body: TBody) => Promise<unknown>) {
  const client = useQueryClient()
  return useSingleMutation({ mutationFn: send, onSettled: () => void client.invalidateQueries({ queryKey: JOBS }) })
}

const jobPath = (id: string) => `/technician/jobs/${encodeURIComponent(id)}`

export const useSetJobStatus = (id: string) =>
  useJobMutation((status: string) => api(`${jobPath(id)}/status`, { method: 'PUT', body: { status } }))

export const useSendReport = (id: string) =>
  useJobMutation((body: { beforePhoto: string; afterPhoto: string; note: string }) =>
    api(`${jobPath(id)}/report`, { method: 'POST', body }))

export function useSetDayOff() {
  const client = useQueryClient()
  return useSingleMutation({
    mutationFn: (body: { date: string; off: boolean }) => api<{ daysOff: string[] }>('/technician/days-off', { method: 'PUT', body }),
    onSettled: () => void client.invalidateQueries({ queryKey: ['/technician/me'] }),
  })
}
