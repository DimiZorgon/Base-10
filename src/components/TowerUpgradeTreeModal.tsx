import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import { ArrowRight, CheckCircle2, Lock, X } from 'lucide-react'
import {
  TOWER_FAMILIES,
  TOWER_FAMILY_IDS,
  TOWER_STAGE_TRANSLATIONS_EN,
  TOWER_STAGES,
  TOWER_UPGRADE_TRANSLATIONS_EN,
} from '../data'
import type { TowerFamilyId } from '../data'
import { translate } from '../data/i18n'
import { useGameStore } from '../store/useGameStore'

interface TowerUpgradeTreeModalProps {
  isOpen?: boolean
  onClose?: () => void
}

const NOOP = () => {}
const FAMILY_LABELS: Record<TowerFamilyId, Parameters<typeof translate>[1]> = {
  add: 'towerAddition',
  sub: 'towerSubtraction',
  eq: 'towerEquality',
}

export default function TowerUpgradeTreeModal({
  isOpen = true,
  onClose = NOOP,
}: TowerUpgradeTreeModalProps) {
  const language = useGameStore((state) => state.language)
  const towerXp = useGameStore((state) => state.towerXp)
  const unlockedUpgrades = useGameStore((state) => state.unlockedUpgrades)
  const unlockUpgrade = useGameStore((state) => state.unlockUpgrade)
  const closeRef = useRef<HTMLButtonElement>(null)
  const dialogRef = useRef<HTMLDivElement>(null)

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
  const handleDialogKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'Tab' || !dialogRef.current) return
    const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
      'button:not(:disabled)',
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

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[rgb(24_24_27_/_68%)] p-3 sm:p-6">
      <div
        ref={dialogRef}
        aria-labelledby="upgrade-tree-title"
        aria-modal="true"
        className="neo-card my-auto flex max-h-[92vh] w-full max-w-6xl flex-col bg-[#faf7f0] p-0"
        onKeyDown={handleDialogKeyDown}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b-2 border-[#18181b] bg-[#fffdf8] p-4 sm:p-5">
          <div>
            <p className="eyebrow">{t('appTitle')} · {t('experience')}</p>
            <h2 className="m-0 text-2xl font-black" id="upgrade-tree-title">
              {t('menuUpgrades')}
            </h2>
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

        <div className="overflow-y-auto p-3 sm:p-5">
          <div className="grid gap-4 lg:grid-cols-3">
            {TOWER_FAMILY_IDS.map((familyId) => {
              const family = TOWER_FAMILIES[familyId]
              const familyXp = towerXp[familyId]
              return (
                <section
                  aria-labelledby={`family-title-${familyId}`}
                  className="neo-card min-w-0 p-3.5"
                  key={familyId}
                  style={{ borderTopColor: family.color, borderTopWidth: 6 }}
                >
                  <header className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <h3 className="m-0 text-lg font-black" id={`family-title-${familyId}`}>
                      {t(FAMILY_LABELS[familyId])}
                    </h3>
                    <span className="rounded-lg border-2 border-[#18181b] bg-[#fef08a] px-2.5 py-0.5 font-mono text-xs font-extrabold">
                      {familyXp} XP
                    </span>
                  </header>

                  {/* Evolution chain */}
                  <div className="mb-3 flex flex-wrap items-center justify-center gap-1.5 rounded-lg border-2 border-[#18181b] bg-[#f3ede0] p-2">
                    {family.stages.map((stageId, idx) => {
                      const stage = TOWER_STAGES[stageId]
                      return (
                        <div key={stageId} className="flex items-center gap-1.5">
                          <span
                            className="grid h-8 w-8 place-items-center rounded-full border-2 border-[#18181b] font-display text-sm font-black text-white"
                            style={{ backgroundColor: stage.color }}
                          >
                            {stage.operator}
                          </span>
                          {idx < family.stages.length - 1 && (
                            <ArrowRight className="h-4 w-4 text-[#52525b]" />
                          )}
                        </div>
                      )
                    })}
                  </div>

                  <div className="grid gap-3">
                    {family.stages.map((stageId) => {
                      const stage = TOWER_STAGES[stageId]
                      const stageName = language === 'en'
                        ? TOWER_STAGE_TRANSLATIONS_EN[stageId].name
                        : stage.name
                      return (
                        <section
                          key={stageId}
                          aria-label={stageName}
                          className="rounded-lg border-2 border-[#18181b] bg-white p-2.5"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className="grid h-6 w-6 place-items-center rounded-full border border-[#18181b] font-display text-xs font-black text-white"
                                style={{ backgroundColor: stage.color }}
                              >
                                {stage.operator}
                              </span>
                              <h4 className="m-0 text-sm font-black">{stageName}</h4>
                            </div>
                            {stage.evolveCost > 0 && (
                              <span className="rounded bg-[#f3ede0] px-1.5 py-0.5 font-mono text-[10px] font-bold">
                                {stage.evolveCost} ✎
                              </span>
                            )}
                          </div>

                          <ol className="grid gap-1.5">
                            {stage.upgrades.map((node) => {
                              const unlocked = unlockedUpgrades.includes(node.id)
                              const copy = language === 'en'
                                ? TOWER_UPGRADE_TRANSLATIONS_EN[node.id]
                                : node
                              const previousUnlocked = node.tier === 1 ||
                                unlockedUpgrades.includes(`${stageId}:${node.tier - 1}`)
                              const hasXp = familyXp >= node.xpCost
                              const canUnlock = !unlocked && previousUnlocked && hasXp
                              const status = unlocked
                                ? t('unlocked')
                                : previousUnlocked && !hasXp
                                  ? t('insufficientXp')
                                  : t('locked')

                              return (
                                <li
                                  className="list-none"
                                  data-testid={`upgrade-node-${node.id}`}
                                  key={node.id}
                                >
                                  <button
                                    aria-label={`${copy.name} — ${status}`}
                                    className="neo-btn w-full flex-col items-stretch gap-0.5 p-2 text-left"
                                    style={{
                                      backgroundColor: unlocked
                                        ? '#dcfce7'
                                        : canUnlock
                                          ? '#fef9c3'
                                          : '#f4f4f5',
                                    }}
                                    disabled={!canUnlock}
                                    onClick={() => unlockUpgrade(familyId, stageId, node.tier)}
                                    type="button"
                                  >
                                    <span className="flex items-center justify-between gap-2 text-xs font-black">
                                      <span>{node.tier}/3 · {copy.name}</span>
                                      {unlocked
                                        ? <CheckCircle2 className="h-4 w-4 text-[#16a34a]" />
                                        : <Lock className="h-3.5 w-3.5 text-[#52525b]" />}
                                    </span>
                                    <span className="text-[11px] font-medium text-[#27272a]">
                                      {copy.description}
                                    </span>
                                    <span className="font-mono text-[10px] font-bold text-[#52525b]">
                                      {node.xpCost} XP · {node.coinCost} ✎ · {status}
                                    </span>
                                  </button>
                                </li>
                              )
                            })}
                          </ol>
                        </section>
                      )
                    })}
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
