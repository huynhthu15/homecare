import { Search } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'

/** People know the problem, not the name of the service. */
const problems = [
  { label: 'Máy lạnh không lạnh', service: 'repair-aircon' },
  { label: 'Rò nước', service: 'repair-water' },
  { label: 'Chập điện', service: 'repair-electric' },
  { label: 'Tủ lạnh lỗi', service: 'repair-fridge' },
  { label: 'Sofa bám bẩn', service: 'cleaning-sofa' },
  { label: 'Kẹt khóa cửa', service: 'repair-lock-door' },
]

export function ProblemFinder() {
  const navigate = useNavigate()
  const [text, setText] = useState('')
  return (
    <div className="mt-8">
      <form
        role="search"
        className="flex max-w-xl gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          navigate(text.trim() ? `/services?q=${encodeURIComponent(text.trim())}` : '/services')
        }}
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Nhà bạn đang cần gì?</span>
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input type="search" className="control pl-10" placeholder="Nhà bạn đang cần gì?" value={text} onChange={(event) => setText(event.target.value)} />
        </label>
        <Button type="submit" variant="cta" className="h-12">Tìm</Button>
      </form>
      <ul className="mt-4 flex max-w-xl flex-wrap gap-2">
        {problems.map((item) => (
          <li key={item.service}>
            <Link to={`/services/${item.service}`} className="flex min-h-11 items-center rounded-full border border-control/60 bg-surface px-4 text-sm font-medium transition-colors hover:border-primary hover:text-primary">{item.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
