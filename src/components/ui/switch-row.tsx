interface Props {
  label: string
  detail: string
  checked: boolean
  onChange: () => void
}

/** A setting that takes effect at once, unlike a choice in a form. */
export function SwitchRow({ label, detail, checked, onChange }: Props) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-4 py-3 text-sm">
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="text-muted">{detail}</span>
      </span>
      <span className="relative h-7 w-12 shrink-0">
        <input type="checkbox" role="switch" checked={checked} onChange={onChange} className="peer absolute inset-0 size-full cursor-[inherit] appearance-none rounded-full border border-control bg-subtle transition-colors checked:border-primary checked:bg-primary" />
        <span aria-hidden className="pointer-events-none absolute left-1 top-1 size-5 rounded-full bg-control transition-transform peer-checked:translate-x-5 peer-checked:bg-primary-ink" />
      </span>
    </label>
  )
}
