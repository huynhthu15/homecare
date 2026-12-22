import { Eye, EyeOff } from 'lucide-react'
import { useState } from 'react'
import { iconButtonClass } from '@/components/ui/button'
import { Field } from '@/components/ui/field'

interface Props {
  label: string
  value: string
  onChange: (value: string) => void
  autoComplete: 'current-password' | 'new-password'
  hint?: string
  error?: string
}

export function PasswordField({ label, value, onChange, autoComplete, hint, error }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <Field label={label} hint={hint} error={error}>
      {(control) => (
        <div className="relative">
          <input
            {...control}
            className="control pr-14"
            type={visible ? 'text' : 'password'}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            autoComplete={autoComplete}
            required
          />
          <button
            type="button"
            className={`${iconButtonClass} !absolute right-0.5 top-0.5`}
            onClick={() => setVisible((current) => !current)}
            aria-label={visible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          >
            {visible ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        </div>
      )}
    </Field>
  )
}
