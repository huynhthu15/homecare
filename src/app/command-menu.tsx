import { Command } from 'cmdk'
import { CalendarCheck, CalendarPlus, Refrigerator, Wrench, type LucideIcon } from 'lucide-react'
import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Dialog } from '@/components/ui/dialog'
import { domainLabel, formatCurrency, matchesText } from '@/lib/format'
import { useBookings, useDevices, useServices } from '@/lib/queries'
import type { Service } from '@/lib/types'
import { useStartingPrice } from '@/lib/use-starting-price'
import { formatAppointment } from '@/lib/schedule'
import { customerNav } from './navigation'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CommandMenu({ open, onOpenChange }: Props) {
  useEffect(() => {
    const toggle = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey)) return
      event.preventDefault()
      onOpenChange(!open)
    }
    document.addEventListener('keydown', toggle)
    return () => document.removeEventListener('keydown', toggle)
  }, [open, onOpenChange])

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Tìm nhanh" hideHeader>
      <CommandContent onDone={() => onOpenChange(false)} />
    </Dialog>
  )
}

function CommandContent({ onDone }: { onDone: () => void }) {
  const navigate = useNavigate()
  const services = useServices().data ?? []
  const priceOf = useStartingPrice()
  const fromPrice = (service: Service) => {
    const price = priceOf(service)
    return price && `từ ${formatCurrency(price)}`
  }
  const bookings = useBookings().data ?? []
  const devices = useDevices().data ?? []

  const go = (to: string) => {
    onDone()
    navigate(to)
  }

  return (
    <Command label="Tìm nhanh" filter={(value, search) => (matchesText(value, search) ? 1 : 0)}>
      <Command.Input
        autoFocus
        placeholder="Gõ để tìm, không cần dấu"
        className="h-14 w-full border-b border-line bg-transparent px-4 text-base outline-none placeholder:text-muted focus-visible:border-primary"
      />
      <Command.List className="max-h-[60dvh] overflow-y-auto p-2">
        <Command.Empty className="p-8 text-center text-sm text-muted">Không có kết quả phù hợp.</Command.Empty>
        <Group heading="Đi tới">
          <Item id="book" icon={CalendarPlus} label="Đặt lịch mới" onSelect={() => go('/book')} />
          {customerNav.map((item) => (
            <Item key={item.to} id={item.to} icon={item.icon} label={item.label} onSelect={() => go(item.to)} />
          ))}
        </Group>
        <Group heading="Đặt dịch vụ">
          {services.filter((item) => item.domain !== 'Tracking').map((item) => (
            <Item
              key={item.id}
              id={item.id}
              icon={Wrench}
              label={item.title}
              detail={[domainLabel(item.domain), fromPrice(item)].filter(Boolean).join(', ')}
              onSelect={() => go(`/book?service=${encodeURIComponent(item.id)}`)}
            />
          ))}
        </Group>
        <Group heading="Lịch hẹn">
          {bookings.map((item) => (
            <Item
              key={item.id}
              id={item.id}
              icon={CalendarCheck}
              label={item.service}
              detail={`${item.id}, ${formatAppointment(item)}`}
              onSelect={() => go(`/bookings/${encodeURIComponent(item.id)}`)}
            />
          ))}
        </Group>
        <Group heading="Thiết bị">
          {devices.map((item) => (
            <Item
              key={item.id}
              id={item.id}
              icon={Refrigerator}
              label={item.name}
              detail={item.room}
              onSelect={() => go(`/devices?device=${encodeURIComponent(item.id)}`)}
            />
          ))}
        </Group>
      </Command.List>
    </Command>
  )
}

const Group = ({ heading, children }: { heading: string; children: React.ReactNode }) => (
  <Command.Group
    heading={heading}
    className="[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:py-2 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-muted"
  >
    {children}
  </Command.Group>
)

interface ItemProps {
  id: string
  icon: LucideIcon
  label: string
  detail?: string
  onSelect: () => void
}

const Item = ({ id, icon: Icon, label, detail = '', onSelect }: ItemProps) => (
  <Command.Item
    value={`${label} ${detail} ${id}`}
    onSelect={onSelect}
    className="flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm aria-selected:bg-primary-soft"
  >
    <Icon size={18} className="shrink-0 text-muted" aria-hidden />
    <span className="font-medium">{label}</span>
    <span className="ml-auto truncate text-right text-xs text-muted">{detail}</span>
  </Command.Item>
)
