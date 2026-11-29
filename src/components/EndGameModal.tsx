import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import type { TowerFamilyId } from '../data'
import type { FinishStats } from '../engine/simulation'
import type { Language } from '../data'
import { translate } from '../data/i18n'

export interface EndGameModalProps {
  finish: FinishStats
  language: Language
  onReplay: () => void
  onNextLevel: () => void
  onBack: () => void
  towerMvpFamily?: TowerFamilyId | null
  nextLevelLabel?: string
}

const FAMILY_LABELS: Record<TowerFamilyId, Parameters<typeof translate>[1]> = {
  add: 'towerAddition',
  sub: 'towerSubtraction',
  eq: 'towerEquality',
}

export function EndGameModal({
  finish,
  language,
  onReplay,
  onNextLevel,
  onBack,
  towerMvpFamily = null,
  nextLevelLabel,
}: EndGameModalProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLElement>(null)
  useEffect(() => { closeRef.current?.focus() }, [])
  const handleKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) return
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>('button:not(:disabled)')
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
  const xpGained = Object.values(finish.xpEarned).reduce((total, xp) => total + xp, 0)

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#252523]/65 p-3">
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-game-title"
        onKeyDown={handleKeyDown}
        tabIndex={-1}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto border-2 border-[#252523] bg-[#fffdf8] p-5 shadow-[6px_6px_0_#252523]"
      >
        <p className="mb-2 font-mono text-[11px] font-bold">{t('appTitle')}</p>
        <h2 id="end-game-title" className="text-3xl font-black">
          {finish.victory ? t('victory') : t('defeat')}
        </h2>
        <dl className="mt-5 grid grid-cols-2 gap-3 border-y-2 border-[#252523] py-4">
          <div><dt className="text-xs text-[#6f6a60]">{t('score')}</dt><dd className="text-xl font-black">{finish.totalResolved}</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('manualSolves')}</dt><dd className="text-xl font-black">{finish.manualKills}</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('towerSolves')}</dt><dd className="text-xl font-black">{finish.towerKills}</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('accuracy')}</dt><dd className="text-xl font-black">{Math.round(finish.accuracy * 100)}%</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('bestCombo')}</dt><dd className="text-xl font-black">{finish.bestCombo}</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('wave')}</dt><dd className="text-xl font-black">{finish.waveReached}</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('towerMvp')}</dt><dd className="text-xl font-black">{towerMvpFamily ? t(FAMILY_LABELS[towerMvpFamily]) : '—'}</dd></div>
          <div><dt className="text-xs text-[#6f6a60]">{t('xpGained')}</dt><dd className="text-xl font-black">{xpGained} XP</dd></div>
        </dl>
        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          <button ref={closeRef} type="button" onClick={onReplay} className="min-h-12 border-2 border-[#252523] bg-[#f5c84c] px-3 font-bold shadow-[3px_3px_0_#252523]">
            {t('restart')}
          </button>
          {finish.victory && (
            <button type="button" onClick={onNextLevel} className="min-h-12 border-2 border-[#252523] bg-[#70b85d] px-3 font-bold shadow-[3px_3px_0_#252523]">
              {nextLevelLabel ?? t('next')}
            </button>
          )}
        </div>
        <button type="button" onClick={onBack} className="mt-3 min-h-11 w-full border-2 border-[#252523] bg-[#fffdf8] px-3 font-bold">
          {t('back')}
        </button>
      </section>
    </div>
  )
}

export default EndGameModal
