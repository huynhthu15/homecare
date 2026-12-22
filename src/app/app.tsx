import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'sonner'
import { DemoBar } from '@/demo/demo-bar'
import { isDemo } from '@/demo/demo-mode'
import { ApiError } from '@/lib/api'
import { useSession } from '@/lib/session'
import { router } from './router'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Only connection and server failures are worth retrying.
      retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

export function App() {
  const token = useSession()?.token

  // One person's data must never be shown to the next person on this device.
  useEffect(() => () => queryClient.clear(), [token])

  return (
    <QueryClientProvider client={queryClient}>
      {isDemo && <DemoBar />}
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors closeButton toastOptions={{ className: 'font-sans' }} />
    </QueryClientProvider>
  )
}
