import { Download, Upload, Volume2, VolumeX } from 'lucide-react'
import { useRef, useState } from 'react'
import { t } from '../data/i18n'
import { useGameStore, type NumpadVisibilityMode } from '../store/useGameStore'
import { ModalDialog } from './ModalDialog'

export interface SettingsModalProps {
  open: boolean
  onClose: () => void
}

export function SettingsModal({ open, onClose }: SettingsModalProps) {
  const locale = useGameStore((s) => s.locale)
  const muted = useGameStore((s) => s.muted)
  const numpadMode = useGameStore((s) => s.numpadMode)
  const adaptiveSpeedDefault = useGameStore((s) => s.adaptiveSpeedDefault)
  const setLocale = useGameStore((s) => s.setLocale)
  const setMuted = useGameStore((s) => s.setMuted)
  const setNumpadMode = useGameStore((s) => s.setNumpadMode)
  const setAdaptiveSpeedDefault = useGameStore((s) => s.setAdaptiveSpeedDefault)
  const exportSaveJson = useGameStore((s) => s.exportSaveJson)
  const importSaveJson = useGameStore((s) => s.importSaveJson)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [statusMessage, setStatusMessage] = useState<{ text: string; ok: boolean } | null>(null)

  const handleExport = () => {
    const json = exportSaveJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `base10-save-${new Date().toISOString().slice(0, 10)}.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const text = await file.text()
    const ok = importSaveJson(text)
    setStatusMessage({
      text: t(locale, ok ? 'importSuccess' : 'importError'),
      ok,
    })
    e.target.value = ''
  }

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={t(locale, 'settingsTitle')}
      closeLabel={t(locale, 'close')}
    >
      <div className="space-y-4">
        <div className="neo-card-sm flex items-center justify-between gap-3 bg-white p-3">
          <span className="font-bold">{t(locale, 'languageLabel')}</span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setLocale('fr')}
              className={`neo-btn px-3 text-sm ${locale === 'fr' ? 'bg-[#facc15]' : ''}`}
            >
              FR
            </button>
            <button
              type="button"
              onClick={() => setLocale('en')}
              className={`neo-btn px-3 text-sm ${locale === 'en' ? 'bg-[#facc15]' : ''}`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="neo-card-sm flex items-center justify-between gap-3 bg-white p-3">
          <span className="font-bold">{t(locale, 'audioLabel')}</span>
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            className={`neo-btn px-3 text-sm ${muted ? 'bg-[#fee2e2]' : 'bg-[#dcfce7]'}`}
          >
            {muted ? (
              <>
                <VolumeX className="h-4 w-4" aria-hidden="true" />
                <span>{t(locale, 'soundOff')}</span>
              </>
            ) : (
              <>
                <Volume2 className="h-4 w-4" aria-hidden="true" />
                <span>{t(locale, 'soundOn')}</span>
              </>
            )}
          </button>
        </div>

        <div className="neo-card-sm space-y-2 bg-white p-3">
          <label htmlFor="numpad-mode-select" className="block font-bold">
            {t(locale, 'numpadModeLabel')}
          </label>
          <select
            id="numpad-mode-select"
            value={numpadMode}
            onChange={(e) => setNumpadMode(e.target.value as NumpadVisibilityMode)}
            className="w-full rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] px-3 py-2 text-sm font-semibold"
          >
            <option value="auto">{t(locale, 'numpadAuto')}</option>
            <option value="always">{t(locale, 'numpadAlways')}</option>
            <option value="hidden">{t(locale, 'numpadHidden')}</option>
          </select>
        </div>

        <label className="neo-card-sm flex cursor-pointer items-center justify-between gap-3 bg-white p-3">
          <span className="font-bold">{t(locale, 'adaptiveDefaultLabel')}</span>
          <input
            id="adaptive-speed-default"
            name="adaptiveSpeedDefault"
            type="checkbox"
            checked={adaptiveSpeedDefault}
            onChange={(e) => setAdaptiveSpeedDefault(e.target.checked)}
            className="h-5 w-5 accent-[var(--blue)]"
          />
        </label>

        <div className="flex flex-wrap gap-2 pt-1">
          <button type="button" onClick={handleExport} className="neo-btn flex-1 bg-[#dbeafe] px-3 text-sm">
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, 'exportSave')}</span>
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="neo-btn flex-1 bg-[#fef9c3] px-3 text-sm"
          >
            <Upload className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, 'importSave')}</span>
          </button>
          <input
            id="import-save-file"
            name="importSaveFile"
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {statusMessage && (
          <p
            className={`rounded-lg border-2 border-[var(--ink)] px-3 py-2 text-sm font-bold ${
              statusMessage.ok ? 'bg-[#dcfce7]' : 'bg-[#fee2e2]'
            }`}
          >
            {statusMessage.text}
          </p>
        )}
      </div>
    </ModalDialog>
  )
}
