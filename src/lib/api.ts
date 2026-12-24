import { getSession, setSession } from './session'

const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:4000'

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

interface Outgoing {
  method: string
  headers: Record<string, string>
  body?: string
}

/** The demo build has no server: the same API code answers inside the browser. */
async function send(path: string, init: Outgoing) {
  if (import.meta.env.MODE !== 'demo') return fetch(`${BASE_URL}${path}`, init)
  const { demoFetch } = await import('@/demo/demo-api')
  return demoFetch(path, init)
}

export async function api<T>(path: string, init: { method?: 'GET' | 'POST' | 'PUT' | 'DELETE'; body?: unknown } = {}): Promise<T> {
  const token = getSession()?.token
  let response: Response

  try {
    response = await send(path, {
      method: init.method ?? 'GET',
      headers: {
        ...(init.body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    })
  } catch {
    throw new ApiError('Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', 0)
  }

  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    // A rejected token means the session has ended; a rejected login has no token to clear.
    if (response.status === 401 && token && !path.endsWith('/login') && getSession()?.token === token) setSession(null)
    throw new ApiError(payload?.message ?? 'Có lỗi xảy ra. Vui lòng thử lại.', response.status)
  }

  return payload as T
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại.'
