import { useState } from 'react'
import type { EnemyArchetypeId, Language } from '../data'
import { translate } from '../data/i18n'

export interface SandboxSpawnSettings {
  archetype: EnemyArchetypeId
  minTerms: number
  maxTerms: number
}

export interface SandboxPanelProps {
  language: Language
  disabled?: boolean
  onSandboxSpawn: (settings: SandboxSpawnSettings) => void
}

const ARCHETYPE_IDS: readonly EnemyArchetypeId[] = ['normal', 'fast', 'tank', 'splitter', 'boss']
const ARCHETYPE_LABELS: Record<EnemyArchetypeId, 'enemyNormal' | 'enemyFast' | 'enemyTank' | 'enemySplitter' | 'enemyBoss'> = {
  normal: 'enemyNormal',
  fast: 'enemyFast',
  tank: 'enemyTank',
  splitter: 'enemySplitter',
  boss: 'enemyBoss',
}

export function SandboxPanel({ language, disabled = false, onSandboxSpawn }: SandboxPanelProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const [archetype, setArchetype] = useState<EnemyArchetypeId>('normal')
  const [minTerms, setMinTerms] = useState(1)
  const [maxTerms, setMaxTerms] = useState(12)
  const clampTerm = (value: number) => Math.max(1, Math.min(12, value))

  return (
    <section aria-label={t('sandbox')} className="border-2 border-[#252523] bg-[#f6f0df] p-3 shadow-[3px_3px_0_#252523]">
      <h2 className="mb-3 text-sm font-black">{t('sandbox')}</h2>
      <label className="grid gap-1 text-xs font-bold">
        {t('enemyType')}
        <select
          value={archetype}
          disabled={disabled}
          onChange={(event) => setArchetype(event.target.value as EnemyArchetypeId)}
          className="min-h-11 border-2 border-[#252523] bg-[#fffdf8] px-2"
        >
          {ARCHETYPE_IDS.map((id) => (
            <option key={id} value={id}>{t(ARCHETYPE_LABELS[id])}</option>
          ))}
        </select>
      </label>
      <fieldset className="mt-3">
        <legend className="mb-2 text-xs font-bold">{t('termCount')}</legend>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs">
            {t('minimum')}
            <input
              aria-label={`${t('minimum')} ${t('termCount')}`}
              type="number"
              min={1}
              max={12}
              value={minTerms}
              disabled={disabled}
              onChange={(event) => setMinTerms(clampTerm(Number(event.target.value) || 1))}
              className="mt-1 min-h-11 w-full border-2 border-[#252523] bg-[#fffdf8] px-2"
            />
          </label>
          <label className="text-xs">
            {t('maximum')}
            <input
              aria-label={`${t('maximum')} ${t('termCount')}`}
              type="number"
              min={1}
              max={12}
              value={maxTerms}
              disabled={disabled}
              onChange={(event) => setMaxTerms(clampTerm(Number(event.target.value) || 12))}
              className="mt-1 min-h-11 w-full border-2 border-[#252523] bg-[#fffdf8] px-2"
            />
          </label>
        </div>
      </fieldset>
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSandboxSpawn({
          archetype,
          minTerms: Math.min(minTerms, maxTerms),
          maxTerms: Math.max(minTerms, maxTerms),
        })}
        className="mt-3 min-h-11 w-full border-2 border-[#252523] bg-[#70b85d] px-3 font-bold shadow-[2px_2px_0_#252523] disabled:opacity-45"
      >
        {t('spawnEnemy')}
      </button>
    </section>
  )
}

export default SandboxPanel
