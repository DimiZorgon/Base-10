import { useEffect, useState } from 'react'
import { ArrowLeft, Lock, Star } from 'lucide-react'
import { CAMPAIGN_MAPS, translate } from '../data'
import type { Grade, MapId } from '../data'
import { useGameStore } from '../store/useGameStore'
import type { Medal } from '../store/useGameStore'
import { MapPreviewCanvas } from './MapPreviewCanvas'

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
    <div className="notebook-paper safe-area-shell min-h-screen">
      <main className="mx-auto w-[min(1160px,calc(100%-24px))] py-5 sm:w-[min(1160px,calc(100%-32px))] sm:py-8">
        <header className="mb-5 flex items-end justify-between gap-4 border-b-2 border-[#18181b] pb-4">
          <div>
            <p className="eyebrow">{translate(language, 'campaignProgress')}</p>
            <h1 className="m-0 text-3xl font-black">{translate(language, 'campaign')}</h1>
          </div>
          {onBack && (
            <button type="button" onClick={onBack} className="neo-btn px-3 py-2 text-sm">
              <ArrowLeft className="h-4 w-4" />
              {translate(language, 'back')}
            </button>
          )}
        </header>

        <fieldset className="neo-card mb-5 flex flex-wrap items-center gap-2 bg-[#f3ede0] p-3">
          <legend className="rounded border-2 border-[#18181b] bg-white px-2 py-0.5 font-mono text-xs font-black">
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
                    ? 'cursor-pointer rounded-lg border-2 border-[#18181b] bg-white px-3 py-1.5 text-sm font-bold has-[:checked]:bg-[#facc15] has-[:checked]:shadow-[2px_2px_0_#18181b]'
                    : 'cursor-not-allowed rounded-lg border-2 border-[#a1a1aa] px-3 py-1.5 text-sm opacity-50'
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
              <li key={map.id} className="list-none">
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
                      ? 'neo-btn w-full flex-col items-stretch justify-between p-3.5 text-left'
                      : 'w-full cursor-not-allowed rounded-xl border-2 border-dashed border-[#71717a] bg-[#e4e4e7] p-3.5 text-left opacity-70'
                  }
                >
                  <div className="mb-2.5 flex w-full items-center justify-between gap-2">
                    <span className="font-mono text-xs font-black">
                      N{String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="flex items-center gap-0.5" aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-3.5 w-3.5 ${
                            star <= map.difficultyStars
                              ? 'fill-[#facc15] text-[#18181b]'
                              : 'text-[#a1a1aa]'
                          }`}
                        />
                      ))}
                    </div>
                    <span
                      className={`rounded border border-[#18181b] px-2 py-0.5 font-mono text-[10px] font-bold ${
                        unlocked ? 'bg-[#4ade80]' : 'bg-[#d4d4d8]'
                      }`}
                    >
                      {unlocked ? translate(language, 'unlocked') : translate(language, 'locked')}
                    </span>
                  </div>

                  <div className="relative mb-2.5 overflow-hidden rounded-lg border-2 border-[#18181b]">
                    <MapPreviewCanvas map={map} />
                    {!unlocked && (
                      <div className="absolute inset-0 grid place-items-center bg-[#18181b]/45">
                        <Lock className="h-8 w-8 text-white" />
                      </div>
                    )}
                  </div>

                  <h2 className="m-0 text-lg font-black">{name}</h2>
                  {!unlocked && (
                    <p className="mt-1 text-xs font-semibold text-[#52525b]">
                      {translate(language, 'mapLocked')}
                    </p>
                  )}
                  {unlocked && (
                    <div className="mt-2.5 grid w-full grid-cols-3 gap-1" aria-label={translate(language, 'campaignProgress')}>
                      {availableGrades.map((grade) => {
                        const completion = progress?.[grade]
                        return (
                          <div
                            key={grade}
                            className="rounded border border-[#18181b] bg-[#faf7f0] px-1 py-1 text-center"
                          >
                            <span className="block text-[9px] font-bold">{translate(language, GRADE_KEYS[grade])}</span>
                            <span className="block font-mono text-[10px] font-extrabold">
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
    </div>
  )
}

export default CampaignMap
