import { Monitor, Moon, Sun } from 'lucide-react'
import { iconButtonClass } from '@/components/ui/button'
import { useTheme, type Theme } from '@/lib/theme'

const next: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' }
const icons = { system: Monitor, light: Sun, dark: Moon }
const labels = { system: 'theo thiết bị', light: 'sáng', dark: 'tối' }

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const Icon = icons[theme]
  const label = `Giao diện ${labels[theme]}. Chuyển sang ${labels[next[theme]]}`
  return (
    <button type="button" className={iconButtonClass} aria-label={label} title={label} onClick={() => setTheme(next[theme])}>
      <Icon size={20} />
    </button>
  )
}
