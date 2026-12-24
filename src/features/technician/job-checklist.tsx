import { Card } from '@/components/ui/card'
import { Choice, ChoiceGroup } from '@/components/ui/choice'
import { useStoredList } from '@/lib/stored-value'
import type { TechnicianJob } from '@/lib/visit-types'

export function JobChecklist({ job }: { job: TechnicianJob }) {
  const [done, setDone] = useStoredList(`homecare_checklist_${job.id}`)
  const items = job.checklist ?? []
  if (items.length === 0) return null

  return (
    <Card>
      <ChoiceGroup legend={`Checklist (${items.filter((item) => done.includes(item)).length}/${items.length})`} className="grid gap-2">
        {items.map((item) => {
          const checked = done.includes(item)
          return (
            <Choice key={item} type="checkbox" name="checklist" checked={checked} onChange={() => setDone(checked ? done.filter((entry) => entry !== item) : [...done, item])} className="items-center font-medium">
              <span className={checked ? 'line-through' : undefined}>{item}</span>
            </Choice>
          )
        })}
      </ChoiceGroup>
    </Card>
  )
}
