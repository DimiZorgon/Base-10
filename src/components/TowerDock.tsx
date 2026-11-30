import { TOWER_FAMILIES, TOWER_FAMILY_IDS, TOWER_STAGES } from '../data'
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
    <section aria-label={t('selectTower')} className="neo-card p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="font-mono text-[11px] font-extrabold uppercase tracking-[0.08em] text-[#52525b]">
          {t('selectTower')}
        </h2>
        {selectedFamily && (
          <button
            type="button"
            onClick={() => onSelectTowerFamily(null)}
            className="rounded border border-[#18181b] bg-[#fee2e2] px-2 py-0.5 text-[11px] font-bold"
          >
            {t('cancelPlacement')}
          </button>
        )}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {TOWER_FAMILY_IDS.map((familyId, index) => {
          const family = TOWER_FAMILIES[familyId]
          const stage = TOWER_STAGES[family.baseStage]
          const labelKey = familyId === 'add'
            ? 'towerAddition'
            : familyId === 'sub'
              ? 'towerSubtraction'
              : 'towerEquality'
          const insufficient = coins < family.cost
          const selected = selectedFamily === familyId
          const chainHint = familyId === 'add'
            ? '+ → × → xⁿ'
            : familyId === 'sub'
              ? '- → ÷ → √'
              : '= → ≡'
          return (
            <button
              key={familyId}
              type="button"
              aria-pressed={selected}
              aria-label={`${t(labelKey)} — ${t('cost')} ${family.cost}`}
              disabled={disabled || insufficient}
              onClick={() => onSelectTowerFamily(selected ? null : familyId)}
              className="neo-btn flex-col gap-1 px-1.5 py-2 text-center"
              style={{ backgroundColor: selected ? '#fde047' : '#fffdf8' }}
            >
              <span
                aria-hidden="true"
                className="relative grid h-9 w-9 place-items-center rounded-full border-2 border-[#18181b] font-display text-xl font-black text-white shadow-[1px_1px_0_#18181b]"
                style={{ backgroundColor: stage.color }}
              >
                {family.operator}
                <span className="absolute -right-1.5 -top-1.5 grid h-4 w-4 place-items-center rounded-full border border-[#18181b] bg-[#fffdf8] font-mono text-[9px] text-[#18181b]">
                  {index + 1}
                </span>
              </span>
              <span className="block w-full truncate text-xs font-extrabold">{t(labelKey)}</span>
              <span className="font-mono text-[9px] font-bold text-[#52525b]">{chainHint}</span>
              <span className="rounded bg-[#f3ede0] px-1.5 py-0.5 font-mono text-[10px] font-extrabold">
                {family.cost} ✎
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

export default TowerDock
