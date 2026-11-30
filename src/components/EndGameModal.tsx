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
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#18181b]/68 p-3">
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="end-game-title"
        onKeyDown={handleKeyDown}
        tabIndex={-1}
        className="neo-card max-h-[92vh] w-full max-w-md overflow-y-auto p-5"
      >
        <p className="eyebrow">{t('appTitle')}</p>
        <h2
          id="end-game-title"
          className={`text-3xl font-black ${finish.victory ? 'text-[#16a34a]' : 'text-[#e11d48]'}`}
        >
          {finish.victory ? t('victory') : t('defeat')}
        </h2>
        <dl className="mt-4 grid grid-cols-2 gap-3 border-y-2 border-[#18181b] py-4">
          <div><dt className="text-xs text-[#52525b]">{t('score')}</dt><dd className="font-mono text-xl font-black">{finish.totalResolved}</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('manualSolves')}</dt><dd className="font-mono text-xl font-black">{finish.manualKills}</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('towerSolves')}</dt><dd className="font-mono text-xl font-black">{finish.towerKills}</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('accuracy')}</dt><dd className="font-mono text-xl font-black">{Math.round(finish.accuracy * 100)}%</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('bestCombo')}</dt><dd className="font-mono text-xl font-black">×{finish.bestCombo}</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('wave')}</dt><dd className="font-mono text-xl font-black">{finish.waveReached}</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('towerMvp')}</dt><dd className="text-lg font-black">{towerMvpFamily ? t(FAMILY_LABELS[towerMvpFamily]) : '—'}</dd></div>
          <div><dt className="text-xs text-[#52525b]">{t('xpGained')}</dt><dd className="font-mono text-xl font-black text-[#7c3aed]">+{xpGained} XP</dd></div>
        </dl>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button ref={closeRef} type="button" onClick={onReplay} className="neo-btn bg-[#facc15] px-3 py-2.5 font-black">
            {t('restart')}
          </button>
          {finish.victory && (
            <button type="button" onClick={onNextLevel} className="neo-btn bg-[#4ade80] px-3 py-2.5 font-black">
              {nextLevelLabel ?? t('continue')}
            </button>
          )}
        </div>
        <button type="button" onClick={onBack} className="neo-btn mt-2.5 w-full bg-[#f3ede0] px-3 py-2">
          {t('back')}
        </button>
      </section>
    </div>
  )
}

export default EndGameModal
