import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { Field } from '@/components/ui/field'
import { RatingInput, Stars } from '@/components/ui/rating'
import { errorMessage } from '@/lib/api'
import { formatDay } from '@/lib/format'
import { useSendReview } from '@/lib/queries'
import type { Booking } from '@/lib/types'
import type { Tracking } from '@/lib/visit-types'

const praise = ['Đúng giờ', 'Gọn gàng', 'Thân thiện', 'Giải thích rõ']
const problems = ['Đến trễ', 'Chưa sạch', 'Chưa hết lỗi', 'Thái độ chưa tốt']

export function ReviewCard({ booking, review }: { booking: Booking; review: Tracking['review'] }) {
  if (!review) return <ReviewForm booking={booking} />
  return (
    <Card title="Đánh giá của bạn">
      <div className="flex flex-wrap items-center gap-3"><Stars value={review.rating} /><span className="text-sm text-muted">{formatDay(review.createdAt)}</span></div>
      {review.comment && <p className="mt-2 [overflow-wrap:anywhere]">{review.comment}</p>}
      {review.tags.length > 0 && <p className="mt-1 text-sm text-muted">{review.tags.join(', ')}</p>}
    </Card>
  )
}

function ReviewForm({ booking }: { booking: Booking }) {
  const send = useSendReview(booking.id)
  const [rating, setRating] = useState(0)
  const [comment, setComment] = useState('')
  const [tags, setTags] = useState<string[]>([])
  const choices = rating >= 4 ? praise : problems

  return (
    <Card title="Đánh giá lần làm này" description="Đánh giá hiện trên hồ sơ kỹ thuật viên cùng tên của bạn.">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          send.mutate({ rating, comment, tags }, {
            onSuccess: () => toast.success('Cảm ơn bạn đã đánh giá'),
            onError: (error) => toast.error(errorMessage(error)),
          })
        }}
      >
        <RatingInput value={rating} onChange={(value) => {
          // Praise and problems are different lists, so choices from the other one are dropped.
          if ((value >= 4) !== (rating >= 4)) setTags([])
          setRating(value)
        }} />
        {rating > 0 && (
          <>
            <ChoiceGroup legend="Điều bạn nhận thấy (không bắt buộc)" className="flex flex-wrap gap-2">
              {choices.map((item) => (
                <Choice key={item} type="checkbox" name="review-tag" checked={tags.includes(item)} onChange={() => setTags(tags.includes(item) ? tags.filter((other) => other !== item) : [...tags, item])} className="items-center !px-4 !py-2 font-medium">{item}</Choice>
              ))}
            </ChoiceGroup>
            <Field label="Nhận xét (không bắt buộc)">
              {(control) => <textarea {...control} className="control h-24 resize-y py-3" value={comment} maxLength={500} onChange={(event) => setComment(event.target.value)} />}
            </Field>
          </>
        )}
        <Button type="submit" disabled={rating === 0} loading={send.isPending}>Gửi đánh giá</Button>
      </form>
    </Card>
  )
}
