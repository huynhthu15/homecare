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

export async function api<T>(path: string, init: { method?: 'GET' | 'POST' | 'PUT'; body?: unknown } = {}): Promise<T> {
  const token = getSession()?.token
  let response: Response

  try {
    response = await fetch(`${BASE_URL}${path}`, {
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
    if (response.status === 401 && token && getSession()?.token === token) setSession(null)
    throw new ApiError(payload?.message ?? 'Có lỗi xảy ra. Vui lòng thử lại.', response.status)
  }

  return payload as T
}

export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Có lỗi xảy ra. Vui lòng thử lại.'
