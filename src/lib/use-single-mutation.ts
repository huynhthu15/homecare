import { useMutation, type UseMutationResult } from '@tanstack/react-query'
import { useRef } from 'react'

interface Options<TResult, TBody> {
  mutationFn: (body: TBody) => Promise<TResult>
  onSuccess?: () => unknown
  onSettled?: () => unknown
}

/**
 * A mutation that ignores calls while one is running. Disabling the button is not enough: the second
 * click of a double click arrives before the button is drawn as disabled.
 */
export function useSingleMutation<TResult, TBody = void>(options: Options<TResult, TBody>): UseMutationResult<TResult, Error, TBody> {
  const running = useRef(false)
  const mutation = useMutation<TResult, Error, TBody>({
    mutationFn: options.mutationFn,
    onSuccess: () => options.onSuccess?.(),
    onSettled: () => {
      running.current = false
      return options.onSettled?.()
    },
  })

  const mutate: typeof mutation.mutate = (...args) => {
    if (running.current) return
    running.current = true
    mutation.mutate(...args)
  }
  return { ...mutation, mutate }
}
