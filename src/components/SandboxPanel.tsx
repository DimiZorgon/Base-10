import { useState } from 'react'
import { MAPS } from '../data'
import type { EnemyArchetypeId, Language, MapId } from '../data'
import { translate } from '../data/i18n'

export interface SandboxSpawnSettings {
  archetype: EnemyArchetypeId
  minTerms: number
  maxTerms: number
}

export interface SandboxPanelProps {
  language: Language
  currentMapId?: MapId
  disabled?: boolean
  onSandboxSpawn: (settings: SandboxSpawnSettings) => void
  onChangeMap?: (mapId: MapId) => void
}

const ARCHETYPE_IDS: readonly EnemyArchetypeId[] = ['normal', 'fast', 'tank', 'splitter', 'boss']
const ARCHETYPE_LABELS: Record<EnemyArchetypeId, 'enemyNormal' | 'enemyFast' | 'enemyTank' | 'enemySplitter' | 'enemyBoss'> = {
  normal: 'enemyNormal',
  fast: 'enemyFast',
  tank: 'enemyTank',
  splitter: 'enemySplitter',
  boss: 'enemyBoss',
}

export function SandboxPanel({
  language,
  currentMapId = 'tutorial',
  disabled = false,
  onSandboxSpawn,
  onChangeMap,
}: SandboxPanelProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const [archetype, setArchetype] = useState<EnemyArchetypeId>('normal')
  const [minTerms, setMinTerms] = useState(1)
  const [maxTerms, setMaxTerms] = useState(8)
  const clampTerm = (value: number) => Math.max(1, Math.min(12, value))

  return (
    <section aria-label={t('sandbox')} className="neo-card bg-[#f3ede0] p-3">
      <h2 className="mb-2.5 text-sm font-black uppercase">{t('sandbox')}</h2>

      {onChangeMap && (
        <label className="mb-2.5 grid gap-1 text-xs font-bold">
          {t('mapSelector')}
          <select
            value={currentMapId}
            disabled={disabled}
            onChange={(event) => onChangeMap(event.target.value as MapId)}
            className="min-h-10 rounded-lg border-2 border-[#18181b] bg-white px-2"
          >
            {MAPS.map((entry) => (
              <option key={entry.id} value={entry.id}>
                {entry.order === 0 ? entry.name : `N${String(entry.order).padStart(2, '0')} · ${entry.name}`}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="grid gap-1 text-xs font-bold">
        {t('enemyType')}
        <select
          value={archetype}
          disabled={disabled}
          onChange={(event) => setArchetype(event.target.value as EnemyArchetypeId)}
          className="min-h-10 rounded-lg border-2 border-[#18181b] bg-white px-2"
        >
          {ARCHETYPE_IDS.map((id) => (
            <option key={id} value={id}>{t(ARCHETYPE_LABELS[id])}</option>
          ))}
        </select>
      </label>

      <fieldset className="mt-2.5">
        <legend className="mb-1 text-xs font-bold">{t('termCount')}</legend>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-xs font-semibold">
            {t('minimum')}
            <input
              aria-label={`${t('minimum')} ${t('termCount')}`}
              type="number"
              min={1}
              max={12}
              value={minTerms}
              disabled={disabled}
              onChange={(event) => setMinTerms(clampTerm(Number(event.target.value) || 1))}
              className="mt-1 min-h-10 w-full rounded-lg border-2 border-[#18181b] bg-white px-2"
            />
          </label>
          <label className="text-xs font-semibold">
            {t('maximum')}
            <input
              aria-label={`${t('maximum')} ${t('termCount')}`}
              type="number"
              min={1}
              max={12}
              value={maxTerms}
              disabled={disabled}
              onChange={(event) => setMaxTerms(clampTerm(Number(event.target.value) || 12))}
              className="mt-1 min-h-10 w-full rounded-lg border-2 border-[#18181b] bg-white px-2"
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
        className="neo-btn mt-3 w-full bg-[#4ade80] px-3 py-2 text-sm font-black"
      >
        {t('spawnEnemy')}
      </button>
    </section>
  )
}

export default SandboxPanel
