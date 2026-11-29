import { TOWER_FAMILIES, TOWER_FAMILY_IDS } from '../data'
import type { Grade, Language, TowerFamilyId } from '../data'
import { translate } from '../data/i18n'

export interface TowerDockProps {
  coins: number
  language: Language
  grade: Grade
  selectedFamily: TowerFamilyId | null
  disabled?: boolean
  onSelectTowerFamily: (family: TowerFamilyId | null) => void
}

export function TowerDock({
  coins,
  language,
  selectedFamily,
  disabled = false,
  onSelectTowerFamily,
}: TowerDockProps) {
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  return (
    <section aria-label={t('selectTower')} className="border-2 border-[#252523] bg-[#fffdf8] p-3 shadow-[3px_3px_0_#252523]">
      <h2 className="mb-3 font-mono text-[11px] font-black tracking-[0.1em]">{t('selectTower')}</h2>
      <div className="grid grid-cols-3 gap-2">
        {TOWER_FAMILY_IDS.map((familyId) => {
          const family = TOWER_FAMILIES[familyId]
          const labelKey = familyId === 'add'
            ? 'towerAddition'
            : familyId === 'sub'
              ? 'towerSubtraction'
              : 'towerEquality'
          const insufficient = coins < family.cost
          const selected = selectedFamily === familyId
          return (
            <button
              key={familyId}
              type="button"
              aria-pressed={selected}
              aria-label={`${t(labelKey)} — ${t('cost')} ${family.cost}`}
              disabled={disabled || insufficient}
              onClick={() => onSelectTowerFamily(selected ? null : familyId)}
              className="min-h-20 min-w-0 border-2 border-[#252523] px-1 py-2 text-center font-bold shadow-[2px_2px_0_#252523] disabled:cursor-not-allowed disabled:opacity-45 aria-pressed:bg-[#f5c84c]"
              style={{ backgroundColor: selected ? '#f5c84c' : '#fffdf8' }}
            >
              <span
                aria-hidden="true"
                className="mx-auto mb-1 grid h-8 w-8 place-items-center rounded-full border-2 border-[#252523] text-lg text-white"
                style={{ backgroundColor: family.color }}
              >
                {family.operator}
              </span>
              <span className="block truncate text-xs">{t(labelKey)}</span>
              <span className="mt-1 block font-mono text-[10px]">{family.cost} · {t('pencils')}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default TowerDock
