import { Check, Delete } from 'lucide-react'
import type { Locale } from '../data/types'
import { t } from '../data/i18n'

export interface NumpadProps {
  value: string
  locale: Locale
  allowNegative: boolean
  shake?: boolean
  compact?: boolean
  onKeyTap?: () => void
  onDigit: (digit: string) => void
  onToggleNegative: () => void
  onBackspace: () => void
  onClear: () => void
  onSubmit: () => void
}

const DIGITS = ['7', '8', '9', '4', '5', '6', '1', '2', '3']

export function Numpad({
  value,
  locale,
  allowNegative,
  shake = false,
  compact = false,
  onKeyTap,
  onDigit,
  onToggleNegative,
  onBackspace,
  onClear,
  onSubmit,
}: NumpadProps) {
  const pressDigit = (d: string) => {
    onKeyTap?.()
    onDigit(d)
  }

  return (
    <div className={`numpad ${compact ? 'gap-1.5' : ''}`}>
      <div
        className={`numpad-display ${shake ? 'animate-comic-shake border-[var(--red)] bg-[#fee2e2]' : ''}`}
        aria-live="polite"
      >
        <span className={value ? 'text-[var(--ink)]' : 'text-[var(--muted)] opacity-60 text-base'}>
          {value || t(locale, 'typeAnswerPlaceholder')}
        </span>
      </div>

      <div className="numpad-grid">
        {DIGITS.slice(0, 3).map((d) => (
          <button
            key={d}
            type="button"
            className="numpad-key"
            onClick={() => pressDigit(d)}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          className="numpad-key numpad-key--operator flex items-center justify-center"
          onClick={() => {
            onKeyTap?.()
            onBackspace()
          }}
          aria-label={t(locale, 'backspace')}
        >
          <Delete className="h-5 w-5" aria-hidden="true" />
        </button>

        {DIGITS.slice(3, 6).map((d) => (
          <button
            key={d}
            type="button"
            className="numpad-key"
            onClick={() => pressDigit(d)}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          className="numpad-key numpad-key--operator"
          onClick={() => {
            onKeyTap?.()
            onClear()
          }}
          aria-label={t(locale, 'clearAnswer')}
        >
          C
        </button>

        {DIGITS.slice(6, 9).map((d) => (
          <button
            key={d}
            type="button"
            className="numpad-key"
            onClick={() => pressDigit(d)}
          >
            {d}
          </button>
        ))}
        <button
          type="button"
          disabled={!allowNegative}
          className="numpad-key numpad-key--operator"
          onClick={() => {
            onKeyTap?.()
            onToggleNegative()
          }}
          aria-label="-"
        >
          +/−
        </button>

        <button
          type="button"
          className="numpad-key col-span-2"
          onClick={() => pressDigit('0')}
        >
          0
        </button>
        <button
          type="button"
          className="numpad-key numpad-key--submit flex items-center justify-center gap-1"
          onClick={onSubmit}
          aria-label={t(locale, 'submitAnswer')}
        >
          <Check className="h-5 w-5" aria-hidden="true" />
          <span className="text-sm font-extrabold uppercase tracking-wide">
            {t(locale, 'submitAnswer')}
          </span>
        </button>
      </div>
    </div>
  )
}
