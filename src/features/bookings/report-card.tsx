import { Card } from '@/components/ui/card'
import type { Tracking } from '@/lib/visit-types'

export function ReportCard({ report }: { report: NonNullable<Tracking['report']> }) {
  const photos = [['Trước khi làm', report.beforePhoto], ['Sau khi làm', report.afterPhoto]] as const
  return (
    <Card title="Báo cáo hoàn thành">
      {report.note && <p className="-mt-3 mb-4 text-sm text-muted [overflow-wrap:anywhere]">{report.note}</p>}
      <div className="grid grid-cols-2 gap-3">
        {photos.map(([label, source]) => (
          <figure key={label}>
            <img src={source} alt={label} className="aspect-[4/3] w-full rounded-control bg-subtle object-cover" />
            <figcaption className="mt-2 text-sm text-muted">{label}</figcaption>
          </figure>
        ))}
      </div>
    </Card>
  )
}
