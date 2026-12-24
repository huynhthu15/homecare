import { Button } from './button'
import { Dialog } from './dialog'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirm: string
  cancel?: string
  loading?: boolean
  onConfirm: () => void
}

export function ConfirmDialog({ open, onOpenChange, title, description, confirm, cancel = 'Giữ lại', loading, onConfirm }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="grid grid-cols-2 gap-2 p-4">
        <Button variant="secondary" onClick={() => onOpenChange(false)}>{cancel}</Button>
        <Button variant="danger" loading={loading} onClick={onConfirm}>{confirm}</Button>
      </div>
    </Dialog>
  )
}
