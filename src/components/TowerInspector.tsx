import { ArrowUpRight, Crosshair, Sparkles, Trash2, X } from 'lucide-react'
import {
  computeTowerStats,
  TOWER_STAGE_TRANSLATIONS_EN,
  TOWER_STAGES,
  TOWER_UPGRADE_TRANSLATIONS_EN,
} from '../data'
import type { Language, TowerStageId } from '../data'
import { translate } from '../data/i18n'
import { getTowerSellRefund } from '../engine/simulation'
import type { TargetMode, TowerInstance } from '../engine/simulation'

export interface TowerInspectorProps {
  tower: TowerInstance | null
  language: Language
  coins: number
  sandbox: boolean
  unlockedUpgrades: readonly string[]
  disabled?: boolean
  onSetTowerTargeting: (id: number, mode: TargetMode) => void
  onUpgradeTower: (id: number) => void
  onEvolveTower: (id: number) => void
  onSellTower: (id: number) => void
  onClose?: () => void
}

const STAGE_LABEL_KEYS: Record<TowerStageId, Parameters<typeof translate>[1]> = {
  add: 'towerAddition',
  mul: 'towerMul',
  pow: 'towerPow',
  sub: 'towerSubtraction',
  div: 'towerDiv',
  sqrt: 'towerSqrt',
  eq: 'towerEquality',
  eq_master: 'towerEqMaster',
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
  onEvolveTower,
  onSellTower,
  onClose,
}: TowerInspectorProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  if (!tower) return null

  const stageDef = TOWER_STAGES[tower.stage]
  const nextStageDef = stageDef.nextStage ? TOWER_STAGES[stageDef.nextStage] : null
  const stageStats = computeTowerStats(tower.stage, tower.stageTier)
  const stageTitle = language === 'en'
    ? TOWER_STAGE_TRANSLATIONS_EN[tower.stage].name
    : stageDef.name
  const nextStageTitle = nextStageDef
    ? (language === 'en' ? TOWER_STAGE_TRANSLATIONS_EN[nextStageDef.id].name : nextStageDef.name)
    : null

  const nextTier = tower.stageTier < 3 ? (tower.stageTier + 1) as 1 | 2 | 3 : null
  const nextNode = nextTier ? stageDef.upgrades[nextTier - 1] : null
  const nextCopy = nextNode
    ? (language === 'en' ? TOWER_UPGRADE_TRANSLATIONS_EN[nextNode.id] : nextNode)
    : null
  const nextUnlocked = nextNode !== null && unlockedUpgrades.includes(nextNode.id)
  const canAffordUpgrade = nextNode !== null && (sandbox || coins >= nextNode.coinCost)
  const canUpgrade = !disabled && nextNode !== null && nextUnlocked && canAffordUpgrade

  const canAffordEvolve = nextStageDef !== null && (sandbox || coins >= nextStageDef.evolveCost)
  const canEvolve = !disabled && nextStageDef !== null && canAffordEvolve
  const sellRefund = getTowerSellRefund(tower)

  const modes: readonly { id: TargetMode; key: 'targetingFirst' | 'targetingLast' | 'targetingStrong' }[] = [
    { id: 'first', key: 'targetingFirst' },
    { id: 'last', key: 'targetingLast' },
    { id: 'strong', key: 'targetingStrong' },
  ]

  return (
    <section
      aria-label={stageTitle}
      className="neo-card p-3"
      style={{ borderTopWidth: 6, borderTopColor: stageDef.color }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-2 border-[#18181b] font-display text-xl font-black text-white shadow-[2px_2px_0_#18181b]"
            style={{ backgroundColor: stageDef.color }}
          >
            {stageDef.operator}
          </span>
          <div>
            <h2 className="text-base font-black leading-tight">{stageTitle}</h2>
            <p className="font-mono text-[11px] font-bold text-[#52525b]">
              {t('activeOps')}: {stageStats.allowedOps.join(' · ')}
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            aria-label={t('closeInspector')}
            onClick={onClose}
            className="neo-btn h-8 w-8 min-h-8 min-w-8 rounded-lg bg-[#f3ede0] p-0"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <dl className="mt-3 grid grid-cols-3 gap-1.5 rounded-lg border-2 border-[#18181b] bg-[#f3ede0] p-2 text-center font-mono text-xs">
        <div>
          <dt className="text-[10px] text-[#52525b]">{t('range')}</dt>
          <dd className="font-extrabold">{tower.range}</dd>
        </div>
        <div>
          <dt className="text-[10px] text-[#52525b]">{t('fireRate')}</dt>
          <dd className="font-extrabold">{(1000 / tower.cooldownMs).toFixed(1)}/s</dd>
        </div>
        <div>
          <dt className="text-[10px] text-[#52525b]">{t('experience')}</dt>
          <dd className="font-extrabold">{tower.xpEarned} XP</dd>
        </div>
      </dl>

      <div className="mt-2.5">
        <p className="mb-1 flex items-center gap-1 font-mono text-[10px] font-extrabold uppercase text-[#52525b]">
          <Crosshair className="h-3 w-3" />
          {t('targetingFirst')} / {t('targetingStrong')}
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {modes.map((mode) => (
            <button
              type="button"
              key={mode.id}
              disabled={disabled}
              aria-pressed={tower.targeting === mode.id}
              onClick={() => onSetTowerTargeting(tower.id, mode.id)}
              className="neo-btn min-h-9 px-1 text-xs"
              style={{
                backgroundColor: tower.targeting === mode.id ? '#38bdf8' : '#fffdf8',
              }}
            >
              {t(mode.key)}
            </button>
          ))}
        </div>
      </div>

      {/* 3-tier upgrades for the current stage */}
      <div className="mt-3 border-t-2 border-dashed border-[#ded8cb] pt-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1 text-xs font-black uppercase">
            <Sparkles className="h-3.5 w-3.5 text-[#d97706]" />
            {t('stageUpgrades')}
          </h3>
          <div className="flex items-center gap-1" aria-label={`${tower.stageTier}/3`}>
            {[1, 2, 3].map((pip) => (
              <span
                key={pip}
                className="inline-block h-3 w-5 rounded-full border-2 border-[#18181b]"
                style={{
                  backgroundColor: pip <= tower.stageTier ? '#facc15' : '#e4e4e7',
                }}
              />
            ))}
          </div>
        </div>

        {nextNode && nextCopy ? (
          <button
            type="button"
            disabled={!canUpgrade}
            onClick={() => onUpgradeTower(tower.id)}
            className="neo-btn w-full flex-col items-stretch gap-1 bg-[#fef9c3] p-2.5 text-left"
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-xs font-black">
                {t('tierLabel')} {nextTier}/3 · {nextCopy.name}
              </span>
              <span className="shrink-0 rounded border border-[#18181b] bg-white px-1.5 py-0.5 font-mono text-[11px] font-extrabold">
                {nextNode.coinCost} ✎
              </span>
            </span>
            <span className="text-[11px] font-medium leading-snug text-[#27272a]">
              {nextCopy.description}
            </span>
            <span className="font-mono text-[10px] font-extrabold uppercase text-[#52525b]">
              {!nextUnlocked
                ? `${t('locked')} (${nextNode.xpCost} XP)`
                : !canAffordUpgrade
                  ? t('insufficientFunds')
                  : `${t('buy')} →`}
            </span>
          </button>
        ) : (
          <div className="rounded-lg border-2 border-[#18181b] bg-[#dcfce7] px-3 py-2 text-center font-mono text-xs font-extrabold text-[#14532d]">
            ★ {t('maxLevel')} ★
          </div>
        )}
      </div>

      {/* Optional Evolution to next operation (+ -> × -> xⁿ, - -> ÷ -> √, = -> ≡) */}
      {nextStageDef && nextStageTitle && (
        <div className="mt-3 border-t-2 border-dashed border-[#ded8cb] pt-3">
          <p className="mb-1.5 font-mono text-[10px] font-extrabold uppercase text-[#52525b]">
            {t('evolution')} ({stageDef.operator} → {nextStageDef.operator})
          </p>
          <button
            type="button"
            disabled={!canEvolve}
            onClick={() => onEvolveTower(tower.id)}
            className="neo-btn w-full justify-between px-3 py-2 text-left"
            style={{ backgroundColor: nextStageDef.accentColor }}
          >
            <span className="flex items-center gap-2">
              <span
                aria-hidden="true"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-[#18181b] font-display text-base font-black text-white"
                style={{ backgroundColor: nextStageDef.color }}
              >
                {nextStageDef.operator}
              </span>
              <span>
                <span className="block text-xs font-black">
                  {t('evolveTo')} {t(STAGE_LABEL_KEYS[nextStageDef.id])}
                </span>
                <span className="block font-mono text-[10px] font-bold text-[#27272a]">
                  {nextStageDef.baseOps.join(' · ')}
                </span>
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1 rounded border-2 border-[#18181b] bg-white px-2 py-1 font-mono text-xs font-extrabold">
              {nextStageDef.evolveCost} ✎
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() => onSellTower(tower.id)}
        className="neo-btn mt-3 w-full bg-[#fecdd3] px-3 py-2 text-xs font-black"
      >
        <Trash2 className="h-4 w-4" />
        {t('sell')} (+{sellRefund} ✎)
      </button>
    </section>
  )
}

export default TowerInspector
