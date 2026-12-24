import { useState } from 'react'
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom'

/**
 * Filters and search text of a list, kept in the address so Back and shared links find the same list.
 * Typing goes to local state first: address updates are too slow to feed a text field and drop letters.
 */
export function useListAddress() {
  const [params, setParams] = useSearchParams()
  const { key } = useLocation()
  const arrival = useNavigationType()
  const [keyword, setKeyword] = useState(params.get('q') ?? '')
  const [seen, setSeen] = useState(key)
  if (arrival !== 'REPLACE' && key !== seen) {
    // Reached by a link or by Back, not by typing here: the address decides.
    setSeen(key)
    setKeyword(params.get('q') ?? '')
  }

  const update = (name: string, value: string) =>
    setParams((current) => {
      if (value) current.set(name, value)
      else current.delete(name)
      return current
    }, { replace: true, preventScrollReset: true })

  const search = (value: string) => {
    setKeyword(value)
    update('q', value)
  }
  return { params, keyword, search, update }
}
