import { useEffect, useState } from 'react'
import { CAMPAIGN_MAPS, translate } from '../data'
import type { Grade, MapId } from '../data'
import { useGameStore } from '../store/useGameStore'
import type { Medal } from '../store/useGameStore'

export interface CampaignMapProps {
  onSelectMap?: (mapId: MapId, grade: Grade) => void
  onMapSelect?: (mapId: MapId, grade: Grade) => void
  onBack?: () => void
  grade?: Grade
}

const MAP_NAME_KEYS = [
  'mapSeyes',
  'mapChalkboard',
  'mapDesk',
  'mapClassroom',
  'mapPlayground',
  'mapCafeteria',
  'mapLibrary',
  'mapLaboratory',
  'mapGymnasium',
  'mapExamRoom',
] as const

const GRADE_KEYS = {
  primaire: 'gradePrimary',
  college: 'gradeMiddle',
  lycee: 'gradeHigh',
} as const

export function CampaignMap({
  onSelectMap,
  onMapSelect,
  onBack,
  grade: gradeOverride,
}: CampaignMapProps) {
  const storeGrade = useGameStore((state) => state.grade)
  const language = useGameStore((state) => state.language)
  const unlockedMaps = useGameStore((state) => state.unlockedMaps)
  const mapProgress = useGameStore((state) => state.mapProgress)
  const [difficulty, setDifficulty] = useState<Grade>(gradeOverride ?? storeGrade)
  const selectedGrade = gradeOverride ?? difficulty

  useEffect(() => {
    if (gradeOverride) setDifficulty(gradeOverride)
  }, [gradeOverride])

  const availableGrades: readonly Grade[] =
    selectedGrade === 'lycee'
      ? ['primaire', 'college', 'lycee']
      : selectedGrade === 'college'
        ? ['primaire', 'college']
        : ['primaire']

  const selectMap = (mapId: MapId) => {
    onSelectMap?.(mapId, selectedGrade)
    onMapSelect?.(mapId, selectedGrade)
  }

  const medalText = (medal: Medal) =>
    medal === 'gold'
      ? translate(language, 'medalGold')
      : medal === 'silver'
        ? translate(language, 'medalSilver')
        : translate(language, 'medalBronze')

  return (
    <main className="mx-auto min-h-screen w-[min(1120px,calc(100%-24px))] py-5 sm:w-[min(1120px,calc(100%-32px))] sm:py-8">
      <header className="mb-5 flex items-end justify-between gap-4 border-b-2 border-[#252523] pb-4">
        <div>
          <p className="mb-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#6f6a60]">
            {translate(language, 'campaignProgress')}
          </p>
          <h1 className="m-0 text-3xl font-black">{translate(language, 'campaign')}</h1>
        </div>
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="border-2 border-[#252523] bg-[#fffdf8] px-3 py-2 font-bold shadow-[2px_2px_0_#252523] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#236f92]"
          >
            {translate(language, 'back')}
          </button>
        )}
      </header>

      <fieldset className="mb-5 flex flex-wrap items-center gap-2 border-2 border-[#252523] bg-[#f6f0df] p-3">
        <legend className="px-2 font-mono text-sm font-black">
          {translate(language, 'difficulty')}
        </legend>
        {(['primaire', 'college', 'lycee'] as const).map((option) => {
          const permitted =
            storeGrade === 'lycee' ||
            (storeGrade === 'college' && option !== 'lycee') ||
            option === 'primaire'
          return (
            <label
              key={option}
              className={
                permitted
                  ? 'cursor-pointer border-2 border-[#252523] bg-[#fffdf8] px-3 py-2 has-[:checked]:bg-[#f5c84c] has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#236f92]'
                  : 'cursor-not-allowed border-2 border-[#9b9588] px-3 py-2 opacity-50'
              }
            >
              <input
                className="sr-only"
                type="radio"
                name="campaign-difficulty"
                value={option}
                checked={selectedGrade === option}
                disabled={!permitted}
                onChange={() => setDifficulty(option)}
              />
              {translate(language, GRADE_KEYS[option])}
            </label>
          )
        })}
      </fieldset>

      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-label={translate(language, 'selectMap')}>
        {CAMPAIGN_MAPS.map((map, index) => {
          const unlocked = unlockedMaps.includes(map.id)
          const name = translate(language, MAP_NAME_KEYS[index])
          const progress = mapProgress[map.id]
          return (
            <li key={map.id}>
              <button
                type="button"
                data-testid={`map-card-${map.id}`}
                disabled={!unlocked}
                aria-label={
                  unlocked
                    ? `${translate(language, 'campaign')} ${index + 1} — ${name}`
                    : `${translate(language, 'campaign')} ${index + 1} — ${name} — ${translate(language, 'locked')}`
                }
                onClick={() => selectMap(map.id)}
                className={
                  unlocked
                    ? 'group min-h-44 w-full border-2 border-[#252523] bg-[#fffdf8] p-4 text-left shadow-[3px_3px_0_#252523] transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-[5px_5px_0_#252523] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#236f92]'
                    : 'min-h-44 w-full cursor-not-allowed border-2 border-dashed border-[#8f897c] bg-[#eee9dd] p-4 text-left opacity-65'
                }
              >
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-black">
                    {translate(language, 'campaign').toUpperCase()} {String(index + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={
                      unlocked
                        ? 'border border-[#252523] bg-[#70b85d] px-2 py-1 font-mono text-[10px] font-bold'
                        : 'border border-[#252523] bg-[#ded8cb] px-2 py-1 font-mono text-[10px] font-bold'
                    }
                  >
                    {unlocked ? translate(language, 'unlocked') : translate(language, 'locked')}
                  </span>
                </div>

                <div
                  aria-hidden="true"
                  className="mb-3 h-14 overflow-hidden border-2 border-[#252523] bg-[linear-gradient(90deg,#faf7f0_24px,transparent_24px),linear-gradient(#79bfe1_2px,transparent_2px)] bg-[length:32px_32px]"
                >
                  <div className="mt-5 h-2 -rotate-6 border-y-2 border-[#252523] bg-[#f5c84c]" />
                </div>

                <h2 className="m-0 text-lg font-black">{name}</h2>
                {!unlocked && (
                  <p className="mt-2 text-sm font-bold">{translate(language, 'mapLocked')}</p>
                )}
                {unlocked && (
                  <div className="mt-3 grid grid-cols-3 gap-1" aria-label={translate(language, 'campaignProgress')}>
                    {availableGrades.map((grade) => {
                      const completion = progress?.[grade]
                      return (
                        <div
                          key={grade}
                          className="border border-[#252523] bg-[#faf7f0] px-1 py-1 text-center"
                        >
                          <span className="block text-[9px] font-bold">{translate(language, GRADE_KEYS[grade])}</span>
                          <span className="block font-mono text-[10px]">
                            {completion?.completed ? medalText(completion.medal) : translate(language, 'medalNone')}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
              </button>
            </li>
          )
        })}
      </ol>
    </main>
  )
}

export default CampaignMap
