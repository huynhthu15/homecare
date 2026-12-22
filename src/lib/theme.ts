import { useEffect, useState } from 'react'

const KEY = 'homecare_theme'
export type Theme = 'light' | 'dark' | 'system'

const read = (): Theme => {
  const value = localStorage.getItem(KEY)
  return value === 'light' || value === 'dark' ? value : 'system'
}

const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)')

const apply = (theme: Theme) =>
  document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && systemDark().matches))

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(read)

  useEffect(() => {
    localStorage.setItem(KEY, theme)
    apply(theme)
    if (theme !== 'system') return
    const media = systemDark()
    const update = () => apply('system')
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [theme])

  return { theme, setTheme }
}
