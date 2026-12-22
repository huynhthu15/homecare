import { useEffect } from 'react'
import { useStoredValue } from './stored-value'

export type Theme = 'light' | 'dark' | 'system'

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

const apply = (theme: Theme) =>
  document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && systemDark().matches))

export function useTheme() {
  const [stored, setTheme] = useStoredValue('homecare_theme')
  const theme: Theme = stored === 'light' || stored === 'dark' ? stored : 'system'

  useEffect(() => {
    apply(theme)
    if (theme !== 'system') return
    const media = systemDark()
    const update = () => apply('system')
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [theme])

  return { theme, setTheme: setTheme as (theme: Theme) => void }
}
