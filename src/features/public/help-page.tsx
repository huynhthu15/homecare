import { Mail, Phone, SearchX } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/states'
import { matchesText } from '@/lib/format'
import { helpTopics, type Question } from './help-topics'

export default function HelpPage() {
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState('')
  const topic = helpTopics.some((item) => item.id === params.get('topic')) ? params.get('topic')! : ''
  const found = helpTopics
    .filter((item) => !topic || item.id === topic)
    .map((item) => ({ ...item, questions: item.questions.filter(({ q, a }) => matchesText(`${q} ${a}`, keyword)) }))
    .filter((item) => item.questions.length > 0)

  return (
    <>
      <PageHeader title="Trợ giúp" />
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0 space-y-4">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Tìm câu trả lời</span>
            <input type="search" className="control" placeholder="Ví dụ: hoàn tiền, bảo hành" value={keyword} onChange={(event) => setKeyword(event.target.value)} />
          </label>
          <ChoiceGroup legend="Chủ đề" className="flex flex-wrap gap-2">
            {[{ id: '', title: 'Tất cả' }, ...helpTopics].map((item) => (
              <Choice key={item.id} name="topic" checked={topic === item.id} onChange={() => setParams(item.id ? { topic: item.id } : {}, { replace: true })} className="items-center !px-4 !py-2 font-semibold">{item.title}</Choice>
            ))}
          </ChoiceGroup>
          {found.length === 0 && <EmptyState icon={SearchX} title="Chưa có câu trả lời phù hợp" description="Thử từ khóa khác, hoặc gọi cho HomeCare." />}
          {found.map((item) => (
            <Card key={item.id} title={item.title}>
              <Questions items={item.questions} open={Boolean(keyword.trim())} />
            </Card>
          ))}
        </div>
        <Card title="Liên hệ">
          <ul className="space-y-3 text-sm">
            <li className="flex gap-2"><Phone size={18} className="shrink-0 text-muted" aria-hidden /><span>1900 0000<span className="block text-muted">08:00 đến 20:00 mỗi ngày</span></span></li>
            <li className="flex gap-2"><Mail size={18} className="shrink-0 text-muted" aria-hidden />hotro@homecare.test</li>
          </ul>
          <p className="mt-4 text-sm text-muted">Đây là đồ án học tập, số điện thoại và email chỉ là mẫu.</p>
        </Card>
      </div>
    </>
  )
}

/** Searching opens the answers it found; otherwise they open one by one. */
export const Questions = ({ items, open = false }: { items: Question[]; open?: boolean }) => (
  <div className="divide-y divide-line">
    {items.map(({ q, a }) => (
      <details key={`${q}-${open}`} open={open} className="group py-1">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control font-semibold marker:content-none">
          {q}
          <span aria-hidden className="shrink-0 text-xl font-normal text-muted group-open:rotate-45">+</span>
        </summary>
        <p className="max-w-prose pb-3 text-muted">{a}</p>
      </details>
    ))}
  </div>
)
