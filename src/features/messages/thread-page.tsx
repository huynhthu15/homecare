import clsx from 'clsx'
import { ArrowLeft, Phone, SendHorizontal } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { Button, buttonClass } from '@/components/ui/button'
import { cardClass } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'
import { Loaded } from '@/components/ui/states'
import { errorMessage } from '@/lib/api'
import { useSendMessage, useThread, type Thread } from '@/lib/conversations'
import { formatAppointment } from '@/lib/schedule'
import { useSession } from '@/lib/session'
import { messageTime } from './message-time'

const quick = {
  customer: ['Bạn sắp đến chưa?', 'Tôi đang ở nhà rồi.', 'Đến nơi thì gọi giúp tôi.'],
  technician: ['Tôi đang trên đường tới.', 'Tôi đã tới trước cửa.', 'Tôi sẽ đến trễ khoảng 10 phút.'],
}

export default function ThreadPage() {
  const { id = '' } = useParams()
  const mine = useSession()?.role === 'technician' ? 'technician' : 'customer'
  const base = mine === 'technician' ? '/tech' : ''
  return (
    <>
      <Link to={`${base}/messages`} className={buttonClass('ghost', '-ml-3 mb-2')}><ArrowLeft size={18} aria-hidden />Tin nhắn</Link>
      <Loaded queries={[useThread(id)]}>
        {(thread) => (
          <>
            <PageHeader
              title={thread.with}
              description={`${thread.service}, ${formatAppointment(thread)}`}
              action={
                <div className="flex flex-wrap gap-2">
                  <Link to={mine === 'technician' ? `/tech/jobs/${encodeURIComponent(thread.jobId)}` : `/bookings/${encodeURIComponent(id)}`} className={buttonClass('secondary')}>
                    {mine === 'technician' ? 'Mở công việc' : 'Xem lịch hẹn'}
                  </Link>
                  {thread.phone && <a href={`tel:${thread.phone.replace(/\s/g, '')}`} className={buttonClass('secondary')}><Phone size={18} aria-hidden />Gọi</a>}
                </div>
              }
            />
            <Conversation key={id} thread={thread} mine={mine} />
          </>
        )}
      </Loaded>
    </>
  )
}

function Conversation({ thread, mine }: { thread: Thread; mine: 'customer' | 'technician' }) {
  const list = useRef<HTMLOListElement>(null)
  const count = thread.messages.length

  // New messages appear at the bottom, so the list follows them.
  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight })
  }, [count])

  return (
    <section aria-label={`Trò chuyện với ${thread.with}`} className={`${cardClass} max-w-3xl overflow-hidden`}>
      <ol ref={list} aria-live="polite" tabIndex={0} className="flex h-[calc(100dvh-33rem)] min-h-40 flex-col lg:h-[45dvh] lg:min-h-64 gap-3 overflow-y-auto p-4 focus-visible:-outline-offset-2">
        {count === 0 && <li className="m-auto max-w-xs text-center text-sm text-muted">Nhắn trước những điều {thread.with} cần biết, như cách vào nhà hoặc đồ cần mang.</li>}
        {thread.messages.map((item) => {
          const own = item.from === mine
          return (
            <li key={item.id} className={clsx('max-w-[80%]', own ? 'ml-auto text-right' : 'mr-auto')}>
              <p className={clsx('inline-block whitespace-pre-wrap rounded-card px-4 py-2.5 text-left [overflow-wrap:anywhere]', own ? 'bg-primary text-primary-ink' : 'bg-subtle')}>
                <span className="sr-only">{own ? 'Bạn: ' : `${thread.with}: `}</span>{item.text}
              </p>
              <p className="mt-1 text-xs text-muted">{messageTime(item.createdAt)}{own && item.readAt && ', đã xem'}</p>
            </li>
          )
        })}
      </ol>
      {thread.open
        ? <Composer bookingId={thread.bookingId} suggestions={quick[mine]} />
        : <p className="border-t border-line p-4 text-sm text-muted">Lịch hẹn đã dừng nên cuộc trò chuyện này chỉ để xem lại.</p>}
    </section>
  )
}

function Composer({ bookingId, suggestions }: { bookingId: string; suggestions: string[] }) {
  const send = useSendMessage(bookingId)
  const [text, setText] = useState('')

  const submit = (content: string) => {
    if (!content.trim()) return
    send.mutate(content, {
      onSuccess: () => setText((current) => (current === content ? '' : current)),
      onError: (error) => toast.error(errorMessage(error)),
    })
  }

  return (
    <div className="border-t border-line p-3">
      <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
        {suggestions.map((item) => (
          <button key={item} type="button" disabled={send.isPending} onClick={() => submit(item)} className="min-h-11 shrink-0 rounded-full border border-control/60 px-4 text-sm font-medium transition-colors hover:border-primary hover:text-primary focus-visible:-outline-offset-2">
            {item}
          </button>
        ))}
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          submit(text)
        }}
      >
        <label className="min-w-0 flex-1">
          <span className="sr-only">Nội dung tin nhắn</span>
          <textarea
            rows={1}
            maxLength={1000}
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              // Enter sends, Shift+Enter starts a new line; an input method composing a word keeps its Enter.
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              submit(text)
            }}
            className="control block h-12 resize-none py-3"
            placeholder="Nhập tin nhắn"
          />
        </label>
        <Button type="submit" className="h-12" loading={send.isPending} disabled={!text.trim()}>
          {!send.isPending && <SendHorizontal size={18} aria-hidden />}Gửi
        </Button>
      </form>
    </div>
  )
}
