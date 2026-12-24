import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError } from './api'
import { getSession, setSession, signOut, useSession, wasLeftBySigningOut } from './session'
import { useStoredList } from './stored-value'
import { useSingleMutation } from './use-single-mutation'

const session = { role: 'customer', token: 't', id: 'U1', name: 'Linh' } as const
const respond = (status: number, body: string) => vi.stubGlobal('fetch', vi.fn(async () => new Response(body, { status })))
const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>

afterEach(() => {
  vi.unstubAllGlobals()
  setSession(null)
})

describe('api', () => {
  it('sends the session and ends it when the server rejects the token', async () => {
    setSession(session)
    respond(401, '{"message":"Hết hạn"}')
    await expect(api('/bookings')).rejects.toMatchObject({ message: 'Hết hạn', status: 401 })
    expect(vi.mocked(fetch).mock.calls[0]?.[1]?.headers).toMatchObject({ Authorization: 'Bearer t' })
    expect(getSession()).toBeNull()
    expect(wasLeftBySigningOut('/')).toBe(false)
  })

  it('keeps the session through other failures and explains them', async () => {
    setSession(session)
    respond(500, '<html>')
    await expect(api('/bookings')).rejects.toThrow('Có lỗi xảy ra')
    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new TypeError('offline'))))
    await expect(api('/bookings')).rejects.toEqual(new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0))
    expect(getSession()).toEqual(session)
  })
})

describe('session', () => {
  it('updates every reader and remembers a deliberate sign-out', () => {
    const { result } = renderHook(() => useSession())
    act(() => setSession(session))
    expect(result.current?.name).toBe('Linh')
    act(() => signOut())
    expect(result.current).toBeNull()
    expect(wasLeftBySigningOut('/')).toBe(true)
  })

  it('treats a damaged session as signed out', () => {
    localStorage.setItem('homecare_session', '{oops')
    expect(getSession()).toBeNull()
  })
})

it('shares a stored list between readers and ignores damaged content', () => {
  localStorage.setItem('list', '{oops')
  const first = renderHook(() => useStoredList('list'))
  const second = renderHook(() => useStoredList('list'))
  expect(first.result.current[0]).toEqual([])
  act(() => first.result.current[1](['a']))
  expect(second.result.current[0]).toEqual(['a'])
})

it('runs a mutation once for a double click, and again after it settles', async () => {
  const send = vi.fn(async () => Promise.reject(new Error('lỗi')))
  const { result } = renderHook(() => useSingleMutation({ mutationFn: send }), { wrapper })
  act(() => {
    result.current.mutate()
    result.current.mutate()
  })
  await waitFor(() => expect(result.current.isError).toBe(true))
  expect(send).toHaveBeenCalledTimes(1)
  act(() => result.current.mutate())
  await waitFor(() => expect(send).toHaveBeenCalledTimes(2))
})
