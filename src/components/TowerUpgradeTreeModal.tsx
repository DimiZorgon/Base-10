import { useEffect, useRef } from 'react'
import type { KeyboardEvent } from 'react'
import {
  TOWER_FAMILIES,
  TOWER_FAMILY_IDS,
  TOWER_UPGRADE_TRANSLATIONS_EN,
} from '../data'
import type { TowerFamilyId, UpgradePathId } from '../data'
import { translate } from '../data/i18n'
import { useGameStore } from '../store/useGameStore'

interface TowerUpgradeTreeModalProps {
  isOpen?: boolean
  onClose?: () => void
}

const NOOP = () => {}
const PATHS: readonly UpgradePathId[] = ['A', 'B', 'C']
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
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[rgb(37_37_35_/_65%)] p-3 sm:p-6">
      <div
        ref={dialogRef}
        aria-labelledby="upgrade-tree-title"
        aria-modal="true"
        className="my-auto flex max-h-[92vh] w-full max-w-6xl flex-col border-2 border-[var(--ink)] bg-[var(--paper)] shadow-[6px_6px_0_var(--ink)]"
        onKeyDown={handleDialogKeyDown}
        role="dialog"
        tabIndex={-1}
      >
        <header className="flex shrink-0 items-start justify-between gap-4 border-b-2 border-[var(--ink)] p-4 sm:p-5">
          <div>
            <p className="eyebrow">{t('appTitle')} · {t('experience')}</p>
            <h2 className="m-0 text-2xl font-black" id="upgrade-tree-title">
              {t('menuUpgrades')}
            </h2>
          </div>
          <button
            aria-label={t('close')}
            className="min-h-11 min-w-11 border-2 border-[var(--ink)] bg-white px-3 font-bold shadow-[2px_2px_0_var(--ink)] focus-visible:outline-2 focus-visible:outline-offset-2"
            onClick={onClose}
            ref={closeRef}
            type="button"
          >
            ×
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
                  className="min-w-0 border-2 border-[var(--ink)] bg-[#fffdf8] p-3 shadow-[3px_3px_0_var(--ink)]"
                  key={familyId}
                  style={{ borderTopColor: family.color, borderTopWidth: 6 }}
                >
                  <header className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                    <h3
                      className="m-0 text-lg font-black"
                      id={`family-title-${familyId}`}
                    >
                      {t(FAMILY_LABELS[familyId])}
                    </h3>
                    <p className="m-0 font-mono text-sm font-bold">
                      {t('experience')}: {familyXp} XP
                    </p>
                  </header>
                  <div className="grid gap-3">
                    {PATHS.map((path, pathIndex) => (
                      <section
                        aria-label={t(`upgradePath${path}` as 'upgradePathA' | 'upgradePathB' | 'upgradePathC')}
                        className="border-t border-[var(--line)] pt-2"
                        key={path}
                      >
                        <h4 className="mb-2 font-bold">{t(`upgradePath${path}` as 'upgradePathA' | 'upgradePathB' | 'upgradePathC')}</h4>
                        <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                          {family.upgrades[pathIndex].map((node) => {
                            const unlocked = unlockedUpgrades.includes(node.id)
                            const copy = language === 'en'
                              ? TOWER_UPGRADE_TRANSLATIONS_EN[node.id]
                              : node
                            const previousUnlocked = node.tier === 1 ||
                              unlockedUpgrades.includes(`${familyId}:${path}:${node.tier - 1}`)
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
                                  className={`min-h-11 w-full border-2 border-[var(--ink)] p-2 text-left ${unlocked ? 'bg-[#e4f2dc]' : 'bg-[#f5f0e5]'} disabled:cursor-not-allowed disabled:opacity-70`}
                                  disabled={!canUnlock}
                                  onClick={() => unlockUpgrade(familyId, path, node.tier)}
                                  type="button"
                                >
                                  <span className="flex items-start justify-between gap-2">
                                    <span className="font-bold">{copy.name}</span>
                                    <span aria-hidden="true" className="font-mono text-xs">
                                      T{node.tier}
                                    </span>
                                  </span>
                                  <span className="mt-1 block text-sm">{copy.description}</span>
                                  <span className="mt-1 block font-mono text-xs">
                                    {node.xpCost} XP · {status}
                                  </span>
                                </button>
                              </li>
                            )
                          })}
                        </ol>
                      </section>
                    ))}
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
