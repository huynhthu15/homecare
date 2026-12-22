import { connectStore, handleRequest } from '../../backend/src/api'
import * as store from './demo-store'

connectStore(store)

/** Answers like `fetch`, from the real API code running in this browser. The lock covers other open tabs. */
export async function demoFetch(url: string, init: { method: string; headers: { Authorization?: string }; body?: string }) {
  const request = {
    method: init.method,
    url,
    headers: { authorization: init.headers.Authorization },
    body: init.body ? JSON.parse(init.body) : {},
  }
  const { status, payload } = await navigator.locks.request('homecare-demo', () => handleRequest(request))
  return new Response(JSON.stringify(payload), { status })
}
