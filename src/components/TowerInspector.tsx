import { TOWER_FAMILIES, TOWER_UPGRADE_TRANSLATIONS_EN } from '../data'
import type { Language, UpgradePathId } from '../data'
import type { TowerInstance, TargetMode } from '../engine/simulation'
import { getTowerUpgradeCost } from '../engine/simulation'
import { translate } from '../data/i18n'

export interface TowerInspectorProps {
  tower: TowerInstance | null
  language: Language
  coins: number
  sandbox: boolean
  unlockedUpgrades: readonly string[]
  disabled?: boolean
  onSetTowerTargeting: (id: number, mode: TargetMode) => void
  onUpgradeTower: (id: number, path: UpgradePathId) => void
  onSellTower: (id: number) => void
}

export function TowerInspector({
  tower,
  language,
  coins,
  sandbox,
  unlockedUpgrades,
  disabled = false,
  onSetTowerTargeting,
  onUpgradeTower,
  onSellTower,
}: TowerInspectorProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  if (!tower) return null
  const family = TOWER_FAMILIES[tower.family]
  const familyLabelKey = tower.family === 'add'
    ? 'towerAddition'
    : tower.family === 'sub'
      ? 'towerSubtraction'
      : 'towerEquality'
  const modes: readonly { id: TargetMode; key: 'targetingFirst' | 'targetingLast' | 'targetingStrong' }[] = [
    { id: 'first', key: 'targetingFirst' },
    { id: 'last', key: 'targetingLast' },
    { id: 'strong', key: 'targetingStrong' },
  ]
  const paths: readonly UpgradePathId[] = ['A', 'B', 'C']
  return (
    <section aria-label={t(familyLabelKey)} className="border-2 border-[#252523] bg-[#fffdf8] p-3 shadow-[3px_3px_0_#252523]">
      <h2 className="mb-2 text-sm font-black">{t(familyLabelKey)}</h2>
      <dl className="grid grid-cols-3 gap-2 font-mono text-xs">
        <div><dt className="text-[#6f6a60]">{t('range')}</dt><dd className="font-bold">{tower.range}</dd></div>
        <div><dt className="text-[#6f6a60]">{t('fireRate')}</dt><dd className="font-bold">{Math.round(60000 / tower.cooldownMs)}</dd></div>
        <div><dt className="text-[#6f6a60]">{t('experience')}</dt><dd className="font-bold">{tower.xpEarned}</dd></div>
      </dl>
      <p className="mt-2 text-xs">{t('towerSolves')}: {tower.kills} · {tower.reductions}</p>
      <div className="mt-3 grid grid-cols-3 gap-2">
        {modes.map((mode) => (
          <button
            type="button"
            key={mode.id}
            disabled={disabled}
            aria-pressed={tower.targeting === mode.id}
            onClick={() => onSetTowerTargeting(tower.id, mode.id)}
            className="min-h-11 border-2 border-[#252523] bg-[#fffdf8] px-1 text-xs font-bold shadow-[2px_2px_0_#252523] disabled:opacity-45 aria-pressed:bg-[#79bfe1]"
          >
            {t(mode.key)}
          </button>
        ))}
      </div>
      <section aria-label={t('upgrade')} className="mt-3 border-t border-[#ded8cb] pt-3">
        <h3 className="mb-2 text-xs font-black">{t('upgrade')}</h3>
        <div className="grid gap-2">
          {paths.map((path, pathIndex) => {
            const tier = tower.upgradeTiers[path] + 1
            const node = tier <= 5 ? family.upgrades[pathIndex][tier - 1] : null
            const activeOtherPaths = paths.filter(
              (candidate) => candidate !== path && tower.upgradeTiers[candidate] > 0,
            )
            const pathLimitReached = activeOtherPaths.length >= 2 ||
              (tier > 2 && activeOtherPaths.length > 0)
            const cost = node ? getTowerUpgradeCost(tower.family, tier) : 0
            const unlocked = node !== null && unlockedUpgrades.includes(node.id)
            const hasFunds = sandbox || coins >= cost
            const status = !node
              ? t('maxLevel')
              : !unlocked || pathLimitReached
                ? t('locked')
              : !hasFunds
                ? t('insufficientFunds')
                : t('buy')
            const copy = node
              ? language === 'en'
                ? TOWER_UPGRADE_TRANSLATIONS_EN[node.id]
                : node
              : null
            return (
              <button
                key={path}
                type="button"
                disabled={disabled || !node || !unlocked || pathLimitReached || !hasFunds}
                aria-label={node && copy
                  ? `${copy.name} · ${status} · ${cost} ${t('pencils')}`
                  : `${t(`upgradePath${path}` as 'upgradePathA' | 'upgradePathB' | 'upgradePathC')} · ${t('maxLevel')}`}
                onClick={() => onUpgradeTower(tower.id, path)}
                className="min-h-11 border-2 border-[#252523] bg-[#f6f0df] p-2 text-left shadow-[2px_2px_0_#252523] disabled:cursor-not-allowed disabled:opacity-55"
              >
                <span className="flex items-start justify-between gap-2">
                  <span className="font-bold">
                    {t(`upgradePath${path}` as 'upgradePathA' | 'upgradePathB' | 'upgradePathC')}
                    {node && copy ? ` · T${tier} ${copy.name}` : ` · ${t('maxLevel')}`}
                  </span>
                  {node && copy && <span className="shrink-0 font-mono text-xs">{cost} {t('pencils')}</span>}
                </span>
                {node && copy && <span className="mt-1 block text-xs">{copy.description}</span>}
                {node && <span className="mt-1 block text-xs font-bold">{status}</span>}
              </button>
            )
          })}
        </div>
      </section>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSellTower(tower.id)}
        className="mt-3 min-h-11 w-full border-2 border-[#252523] bg-[#f2d0c8] px-3 font-bold shadow-[2px_2px_0_#252523] disabled:opacity-45"
      >
        {t('sell')}
      </button>
    </section>
  )
}

export default TowerInspector
