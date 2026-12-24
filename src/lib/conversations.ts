import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './api'
import { useSession } from './session'
import { useSingleMutation } from './use-single-mutation'
import type { Conversation, Message } from './visit-types'

const LIST_INTERVAL_MS = 20_000
const THREAD_INTERVAL_MS = 4_000
const KEY = '/conversations'

export interface Thread extends Conversation {
  messages: Message[]
}

/** The same addresses serve both sides; the server tells them apart by who is signed in. */
export function useConversations() {
  const role = useSession()?.role
  return useQuery({
    queryKey: [KEY],
    queryFn: () => api<Conversation[]>(KEY),
    enabled: role === 'customer' || role === 'technician',
    refetchInterval: LIST_INTERVAL_MS,
  })
}

export const useUnreadMessages = () => (useConversations().data ?? []).reduce((sum, item) => sum + item.unread, 0)

/** Opening a conversation marks it as read, so the list is refreshed when that clears something. */
export function useThread(bookingId: string) {
  const client = useQueryClient()
  return useQuery({
    queryKey: [KEY, bookingId],
    queryFn: async () => {
      const thread = await api<Thread>(`${KEY}/${encodeURIComponent(bookingId)}`)
      client.setQueryData<Conversation[]>([KEY], (list) => list?.map((item) => (item.bookingId === bookingId ? { ...item, unread: 0 } : item)))
      return thread
    },
    refetchInterval: THREAD_INTERVAL_MS,
  })
}

export function useSendMessage(bookingId: string) {
  const client = useQueryClient()
  return useSingleMutation({
    mutationFn: (text: string) => api<Message>(`${KEY}/${encodeURIComponent(bookingId)}`, { method: 'POST', body: { text } }),
    onSuccess: () => client.invalidateQueries({ queryKey: [KEY] }),
  })
}
