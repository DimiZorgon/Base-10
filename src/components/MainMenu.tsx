import {
  BookOpen,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Infinity as InfinityIcon,
  Languages,
  Map as MapIcon,
  Settings,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { Grade } from '../data/types'
import { translate } from '../data/i18n'
import { useGameStore } from '../store/useGameStore'

export interface MainMenuProps {
  onTutorial?: () => void
  onCampaign?: () => void
  onSandbox?: () => void
  onArcade?: () => void
  onTowerUpgrades?: () => void
  onSettings?: () => void
  onGradeChange?: (grade: Grade) => void
  onUpgrades?: () => void
}

const GRADES: readonly Grade[] = ['primaire', 'college', 'lycee']
const GRADE_BADGE: Record<Grade, string> = {
  primaire: 'ℕ  (0, 1, 2…)',
  college: 'ℤ  (−5, √9, 2²)',
  lycee: 'ℚ  (3/4, −5/2)',
}

export function MainMenu({
  onTutorial,
  onCampaign,
  onSandbox,
  onArcade,
  onTowerUpgrades,
  onSettings,
  onGradeChange,
  onUpgrades,
}: MainMenuProps) {
  const grade = useGameStore((state) => state.grade)
  const language = useGameStore((state) => state.language)
  const muted = useGameStore((state) => state.muted)
  const arcadeBest = useGameStore((state) => state.arcadeBest)
  const setGrade = useGameStore((state) => state.setGrade)
  const setLanguage = useGameStore((state) => state.setLanguage)
  const setMuted = useGameStore((state) => state.setMuted)

  const gradeLabel: Record<Grade, 'gradePrimary' | 'gradeMiddle' | 'gradeHigh'> = {
    primaire: 'gradePrimary',
    college: 'gradeMiddle',
    lycee: 'gradeHigh',
  }

  const handleGrade = (nextGrade: Grade) => {
    setGrade(nextGrade)
    onGradeChange?.(nextGrade)
  }

  return (
    <div className="notebook-paper safe-area-shell min-h-screen">
      <main className="mx-auto w-[min(1140px,calc(100%-24px))] py-6 sm:w-[min(1140px,calc(100%-32px))] sm:py-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#18181b] pb-5">
          <div className="flex items-center gap-3.5">
            <span
              aria-hidden="true"
              className="grid aspect-square w-14 -rotate-6 place-items-center rounded-xl border-2 border-[#18181b] bg-[#facc15] font-mono text-2xl font-black shadow-[3px_3px_0_#18181b]"
            >
              10
            </span>
            <div>
              <p className="eyebrow">LABO-118 × TOWER DEFENSE</p>
              <h1 className="m-0 text-3xl font-black tracking-tight sm:text-4xl">
                {translate(language, 'appTitle')}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setLanguage(language === 'fr' ? 'en' : 'fr')}
              className="neo-btn px-3 py-1.5 text-xs font-extrabold uppercase"
            >
              <Languages className="h-4 w-4" />
              {language.toUpperCase()}
            </button>
            <button
              type="button"
              aria-label={translate(language, 'audio')}
              onClick={() => setMuted(!muted)}
              className="neo-btn px-3 py-1.5 text-xs"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#e11d48]" /> : <Volume2 className="h-4 w-4 text-[#16a34a]" />}
            </button>
          </div>
        </header>

        <section
          aria-label={translate(language, 'menuPlay')}
          className="mt-6 grid gap-5 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_310px]"
        >
          <div className="neo-card p-5 sm:p-7">
            <p className="eyebrow">{translate(language, 'campaignProgress')}</p>
            <h2 className="mb-6 text-2xl font-black leading-tight sm:text-4xl">
              {translate(language, 'tagline')}
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                className="neo-btn min-h-16 justify-start bg-[#fef08a] px-4 py-3 text-left text-base"
                onClick={onTutorial}
              >
                <BookOpen className="h-5 w-5 shrink-0" />
                <span>{translate(language, 'menuTutorial')}</span>
              </button>

              <button
                type="button"
                className="neo-btn min-h-16 justify-start bg-[#4ade80] px-4 py-3 text-left text-base"
                onClick={onCampaign}
              >
                <MapIcon className="h-5 w-5 shrink-0" />
                <span>{translate(language, 'menuCampaign')}</span>
              </button>

              <button
                type="button"
                className="neo-btn min-h-16 justify-start bg-[#bae6fd] px-4 py-3 text-left text-base"
                onClick={onSandbox}
              >
                <FlaskConical className="h-5 w-5 shrink-0" />
                <span>{translate(language, 'menuSandbox')}</span>
              </button>

              <button
                type="button"
                className="neo-btn min-h-16 justify-between bg-[#fed7aa] px-4 py-3 text-left text-base"
                onClick={onArcade}
              >
                <span className="flex items-center gap-2">
                  <InfinityIcon className="h-5 w-5 shrink-0" />
                  {translate(language, 'menuArcade')}
                </span>
                {arcadeBest.wave > 0 && (
                  <span className="rounded border border-[#18181b] bg-white px-2 py-0.5 font-mono text-xs font-extrabold">
                    V{arcadeBest.wave}
                  </span>
                )}
              </button>

              <button
                type="button"
                className="neo-btn min-h-16 justify-start bg-[#e9d5ff] px-4 py-3 text-left text-base"
                onClick={() => (onTowerUpgrades ?? onUpgrades)?.()}
              >
                <GitBranch className="h-5 w-5 shrink-0" />
                <span>{translate(language, 'menuUpgrades')}</span>
              </button>

              <button
                type="button"
                className="neo-btn min-h-16 justify-start bg-[#f3ede0] px-4 py-3 text-left text-base"
                onClick={onSettings}
              >
                <Settings className="h-5 w-5 shrink-0" />
                <span>{translate(language, 'menuSettings')}</span>
              </button>
            </div>
          </div>

          <fieldset className="neo-card h-fit bg-[#f3ede0] p-4">
            <legend className="flex items-center gap-1.5 rounded-lg border-2 border-[#18181b] bg-[#fffdf8] px-2.5 py-1 font-mono text-xs font-black">
              <GraduationCap className="h-4 w-4" />
              {translate(language, 'grade')}
            </legend>
            <div className="mt-2 grid gap-2.5">
              {GRADES.map((option) => (
                <label
                  key={option}
                  className={`flex min-h-14 cursor-pointer items-center justify-between gap-2 rounded-xl border-2 border-[#18181b] px-3 py-2 transition ${
                    grade === option
                      ? 'bg-[#facc15] shadow-[2px_2px_0_#18181b]'
                      : 'bg-white hover:bg-[#fefce8]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <input
                      type="radio"
                      name="study-grade"
                      value={option}
                      checked={grade === option}
                      onChange={() => handleGrade(option)}
                      className="h-4 w-4 accent-[#18181b]"
                    />
                    <span className="font-extrabold">{translate(language, gradeLabel[option])}</span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-[#52525b]">
                    {GRADE_BADGE[option]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>
      </main>
    </div>
  )
}

export default MainMenu
