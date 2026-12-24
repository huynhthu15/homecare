import { Camera } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field } from '@/components/ui/field'
import { errorMessage } from '@/lib/api'
import type { TechnicianJob } from '@/lib/visit-types'
import { compressPhoto } from './compress-photo'
import { useLocationSharing } from './location-sharing'
import { useSendReport } from './technician-queries'

function readReport(key: string) {
  const empty = { beforePhoto: '', afterPhoto: '', note: '' }
  try {
    return { ...empty, ...(JSON.parse(sessionStorage.getItem(key) ?? '{}') as Partial<typeof empty>) }
  } catch {
    return empty
  }
}

export function ReportForm({ job }: { job: TechnicianJob }) {
  const send = useSendReport(job.id)
  const { jobId, stop } = useLocationSharing()
  const key = `homecare_report_${job.id}`
  const [saved] = useState(() => readReport(key))
  const [beforePhoto, setBefore] = useState(saved.beforePhoto)
  const [afterPhoto, setAfter] = useState(saved.afterPhoto)
  const [note, setNote] = useState(saved.note)
  const sent = useRef(false)

  // The photo taken before the work must survive a call, a message or a reload.
  useEffect(() => {
    if (sent.current) return
    try {
      sessionStorage.setItem(key, JSON.stringify({ beforePhoto, afterPhoto, note }))
    } catch {
      // Storage is full: the form still works, it just is not remembered.
    }
  }, [key, beforePhoto, afterPhoto, note])
  const ready = Boolean(beforePhoto && afterPhoto)

  return (
    <Card title="Báo cáo hoàn thành" description="Khách sẽ thấy hai ảnh và ghi chú này.">
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault()
          send.mutate({ beforePhoto, afterPhoto, note }, {
            onSuccess: () => {
              sent.current = true
              sessionStorage.removeItem(key)
              if (jobId === job.id) stop()
              toast.success('Đã hoàn thành công việc')
            },
            onError: (error) => toast.error(errorMessage(error)),
          })
        }}
      >
        <div className="grid grid-cols-2 gap-3">
          <PhotoInput label="Ảnh trước" value={beforePhoto} onChange={setBefore} />
          <PhotoInput label="Ảnh sau" value={afterPhoto} onChange={setAfter} />
        </div>
        <Field label="Ghi chú cho khách">
          {(control) => <textarea {...control} className="control h-24 resize-y py-3" value={note} onChange={(event) => setNote(event.target.value)} />}
        </Field>
        <Button type="submit" variant="cta" className="h-14 w-full !text-base" disabled={!ready} loading={send.isPending}>Hoàn thành công việc</Button>
        {!ready && <p className="text-center text-sm text-muted">Cần đủ ảnh trước và ảnh sau để hoàn thành.</p>}
      </form>
    </Card>
  )
}

function PhotoInput({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const pick = async (file: File | undefined) => {
    if (!file) return
    try {
      onChange(await compressPhoto(file))
    } catch {
      toast.error('Không đọc được ảnh này. Hãy thử ảnh JPG hoặc PNG.')
    }
  }

  return (
    <label className="relative block aspect-[4/3] cursor-pointer overflow-hidden rounded-control border-2 border-dashed border-control/70 bg-subtle has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary">
      <input type="file" accept="image/*" className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={(event) => void pick(event.target.files?.[0])} />
      {value && <img src={value} alt="" className="size-full object-cover" />}
      <span className={value ? 'absolute inset-x-0 bottom-0 bg-slate-950/75 p-2 text-center text-sm font-semibold text-white' : 'flex size-full flex-col items-center justify-center gap-2 text-sm font-semibold'}>
        {!value && <Camera size={26} aria-hidden />}{label}{value && ' (chạm để đổi)'}
      </span>
    </label>
  )
}
