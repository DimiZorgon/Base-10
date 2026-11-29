export type StudyGrade = 'primaire' | 'college' | 'lycee'

interface NumpadProps {
  grade: StudyGrade
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  disabled?: boolean
}

function isSubmittable(value: string) {
  return value !== '' && value !== '-' && !value.endsWith('/')
}

export default function Numpad({
  grade,
  value,
  onChange,
  onSubmit,
  disabled = false,
}: NumpadProps) {
  const appendDigit = (digit: string) => onChange(`${value}${digit}`)
  const appendNegativeSign = () => {
    if (value === '') onChange('-')
  }
  const appendFractionSlash = () => {
    if (value !== '' && value !== '-' && !value.includes('/')) {
      onChange(`${value}/`)
    }
  }
  const removeLastCharacter = () => onChange(value.slice(0, -1))
  const canSubmit = !disabled && isSubmittable(value)

  return (
    <section className="numpad" aria-label="Clavier de réponse">
      <output className="numpad-display" aria-label="Saisie en cours" aria-live="polite">
        {value || '…'}
      </output>
      <div className="numpad-grid">
        {[7, 8, 9, 4, 5, 6, 1, 2, 3].map((digit) => (
          <button
            className="numpad-key"
            disabled={disabled}
            key={digit}
            onClick={() => appendDigit(String(digit))}
            type="button"
          >
            {digit}
          </button>
        ))}
        {grade !== 'primaire' ? (
          <button
            aria-label="Signe négatif"
            className="numpad-key numpad-key--operator"
            disabled={disabled || value !== ''}
            onClick={appendNegativeSign}
            type="button"
          >
            −
          </button>
        ) : (
          <span className="numpad-spacer" aria-hidden="true" />
        )}
        <button
          className="numpad-key"
          disabled={disabled}
          onClick={() => appendDigit('0')}
          type="button"
        >
          0
        </button>
        {grade === 'lycee' ? (
          <button
            aria-label="Fraction"
            className="numpad-key numpad-key--operator"
            disabled={disabled || value === '' || value === '-' || value.includes('/')}
            onClick={appendFractionSlash}
            type="button"
          >
            /
          </button>
        ) : (
          <span className="numpad-spacer" aria-hidden="true" />
        )}
        <button
          aria-label="Effacer le dernier caractère"
          className="numpad-key numpad-key--operator"
          disabled={disabled || value === ''}
          onClick={removeLastCharacter}
          type="button"
        >
          ⌫
        </button>
        <button
          aria-label="Valider la réponse"
          className="numpad-key numpad-key--submit"
          disabled={!canSubmit}
          onClick={onSubmit}
          type="button"
        >
          ✓
        </button>
      </div>
    </section>
  )
}
