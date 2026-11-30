import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent, KeyboardEvent, ReactNode } from 'react'
import { X } from 'lucide-react'
import { LANGUAGES } from '../data'
import type { Grade, Language } from '../data'
import { translate } from '../data/i18n'
import {
  MAX_SAVE_JSON_CHARS,
  useGameStore,
} from '../store/useGameStore'

interface SettingsModalProps {
  isOpen?: boolean
  onClose?: () => void
}

const NOOP = () => {}
const GRADES: readonly { value: Grade; key: 'gradePrimary' | 'gradeMiddle' | 'gradeHigh' }[] = [
  { value: 'primaire', key: 'gradePrimary' },
  { value: 'college', key: 'gradeMiddle' },
  { value: 'lycee', key: 'gradeHigh' },
]

export default function SettingsModal({
  isOpen = true,
  onClose = NOOP,
}: SettingsModalProps) {
  const grade = useGameStore((state) => state.grade)
  const language = useGameStore((state) => state.language)
  const muted = useGameStore((state) => state.muted)
  const autoStart = useGameStore((state) => state.autoStart)
  const setGrade = useGameStore((state) => state.setGrade)
  const setLanguage = useGameStore((state) => state.setLanguage)
  const setMuted = useGameStore((state) => state.setMuted)
  const setAutoStart = useGameStore((state) => state.setAutoStart)
  const resetSave = useGameStore((state) => state.resetSave)
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const [confirmReset, setConfirmReset] = useState(false)
  const [feedback, setFeedback] = useState<{ key: 'exportSuccess' | 'saveImportSuccess' | 'saveImportError' | 'saveInvalid' | 'saveReset'; error?: boolean } | null>(null)

  useEffect(() => {
    if (!isOpen) return
    closeRef.current?.focus()
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const exportCurrentSave = () => {
    try {
      const json = useGameStore.getState().exportSave()
      const url = URL.createObjectURL(
        new Blob([json], { type: 'application/json' }),
      )
      const link = document.createElement('a')
      link.href = url
      link.download = 'base-10-save.json'
      link.click()
      URL.revokeObjectURL(url)
      setFeedback({ key: 'exportSuccess' })
    } catch {
      setFeedback({ key: 'saveImportError', error: true })
    }
  }

  const importFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    if (file.size > MAX_SAVE_JSON_CHARS) {
      setFeedback({ key: 'saveInvalid', error: true })
      return
    }
    try {
      const json = await file.text()
      if (json.length > MAX_SAVE_JSON_CHARS) {
        setFeedback({ key: 'saveInvalid', error: true })
        return
      }
      const result = useGameStore.getState().importSave(json)
      setFeedback(
        result.success
          ? { key: 'saveImportSuccess' }
          : { key: 'saveInvalid', error: true },
      )
    } catch {
      setFeedback({ key: 'saveImportError', error: true })
    }
  }

  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) return
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not(:disabled), select:not(:disabled), input:not(:disabled)',
    )
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const label = (children: ReactNode, htmlFor: string) => (
    <label className="mb-1.5 block text-sm font-extrabold" htmlFor={htmlFor}>{children}</label>
  )

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[rgb(24_24_27_/_68%)] p-3 sm:p-6">
      <div
        ref={dialogRef}
        aria-labelledby="settings-title"
        aria-modal="true"
        className="neo-card my-auto w-full max-w-xl bg-[#faf7f0] p-4 sm:p-6"
        onKeyDown={handleDialogKeyDown}
        role="dialog"
        tabIndex={-1}
      >
        <header className="mb-5 flex items-start justify-between gap-4 border-b-2 border-[#18181b] pb-3">
          <div>
            <p className="eyebrow">{t('appTitle')} · {t('menuSettings')}</p>
            <h2 className="m-0 text-2xl font-black" id="settings-title">{t('settings')}</h2>
          </div>
          <button
            aria-label={t('close')}
            className="neo-btn h-10 w-10 p-0"
            onClick={onClose}
            ref={closeRef}
            type="button"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            {label(t('grade'), 'settings-grade')}
            <select
              className="min-h-11 w-full rounded-lg border-2 border-[#18181b] bg-white px-3 font-semibold"
              id="settings-grade"
              onChange={(event) => setGrade(event.target.value as Grade)}
              value={grade}
            >
              {GRADES.map((option) => (
                <option key={option.value} value={option.value}>{t(option.key)}</option>
              ))}
            </select>
          </div>
          <div>
            {label(t('language'), 'settings-language')}
            <select
              className="min-h-11 w-full rounded-lg border-2 border-[#18181b] bg-white px-3 font-semibold"
              id="settings-language"
              onChange={(event) => setLanguage(event.target.value as Language)}
              value={language}
            >
              {LANGUAGES.map((option) => (
                <option key={option} value={option}>
                  {t(option === 'fr' ? 'french' : 'english')}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="my-4 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border-2 border-[#18181b] bg-white p-3">
            <span className="font-extrabold">{t('audio')}</span>
            <button
              aria-checked={!muted}
              aria-label={t('audio')}
              className="neo-btn min-w-24 bg-[#facc15] px-3 py-1.5 text-sm"
              onClick={() => setMuted(!muted)}
              role="switch"
              type="button"
            >
              {t(muted ? 'audioOff' : 'audioOn')}
            </button>
          </div>
          <div className="flex items-center justify-between rounded-xl border-2 border-[#18181b] bg-white p-3">
            <span className="font-extrabold">{t('autoStart')}</span>
            <button
              aria-checked={autoStart}
              aria-label={t('autoStart')}
              className="neo-btn min-w-24 px-3 py-1.5 text-sm"
              style={{ backgroundColor: autoStart ? '#bbf7d0' : '#f3ede0' }}
              onClick={() => setAutoStart(!autoStart)}
              role="switch"
              type="button"
            >
              {t(autoStart ? 'audioOn' : 'audioOff')}
            </button>
          </div>
        </div>

        <section aria-label={t('settings')} className="grid gap-3 sm:grid-cols-2">
          <button
            className="neo-btn bg-[#4ade80] p-3 text-sm font-black"
            onClick={exportCurrentSave}
            type="button"
          >
            {t('saveExport')}
          </button>
          <label className="neo-btn cursor-pointer bg-[#bae6fd] p-3 text-sm font-black">
            <span>{t('saveImport')}</span>
            <input
              accept=".json,application/json"
              aria-label={t('saveImport')}
              className="sr-only"
              onChange={importFile}
              type="file"
            />
          </label>
        </section>

        {feedback && (
          <p
            aria-live="polite"
            className={`mt-4 rounded-lg border-2 p-3 text-sm font-bold ${feedback.error ? 'border-red-800 bg-red-100 text-red-900' : 'border-green-800 bg-green-100 text-green-900'}`}
            role={feedback.error ? 'alert' : 'status'}
          >
            {feedback.key === 'saveReset'
              ? `${t(feedback.key)} ✓`
              : t(feedback.key)}
          </p>
        )}

        <footer className="mt-5 border-t-2 border-[#18181b] pt-4">
          {!confirmReset ? (
            <button
              className="neo-btn bg-[#fed7aa] px-4 py-2 text-sm font-black"
              onClick={() => setConfirmReset(true)}
              type="button"
            >
              {t('saveReset')}
            </button>
          ) : (
            <section
              aria-labelledby="reset-confirm-title"
              className="rounded-xl border-2 border-[#18181b] bg-[#fef3c7] p-3"
              role="alertdialog"
            >
              <p className="mb-3 font-bold" id="reset-confirm-title">
                {t('saveResetConfirm')}
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  className="neo-btn bg-[#f97316] px-4 py-1.5 text-white"
                  onClick={() => {
                    resetSave()
                    setConfirmReset(false)
                    setFeedback({ key: 'saveReset' })
                  }}
                  type="button"
                >
                  {t('confirm')}
                </button>
                <button
                  className="neo-btn bg-white px-4 py-1.5"
                  onClick={() => setConfirmReset(false)}
                  type="button"
                >
                  {t('cancel')}
                </button>
              </div>
            </section>
          )}
        </footer>
      </div>
    </div>
  )
}
