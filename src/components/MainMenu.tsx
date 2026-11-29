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
  /** Short alias for integrations that call the upgrades screen "onUpgrades". */
  onUpgrades?: () => void
}

const GRADES: readonly Grade[] = ['primaire', 'college', 'lycee']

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
  const setGrade = useGameStore((state) => state.setGrade)

  const gradeLabel: Record<Grade, 'gradePrimary' | 'gradeMiddle' | 'gradeHigh'> = {
    primaire: 'gradePrimary',
    college: 'gradeMiddle',
    lycee: 'gradeHigh',
  }

  const handleGrade = (nextGrade: Grade) => {
    setGrade(nextGrade)
    onGradeChange?.(nextGrade)
  }

  const actionButton =
    'min-h-14 w-full border-2 border-[#252523] bg-[#fffdf8] px-4 py-3 text-left font-bold shadow-[3px_3px_0_#252523] transition-[transform,box-shadow] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-[#236f92]'

  return (
    <main className="mx-auto min-h-screen w-[min(1120px,calc(100%-32px))] py-6 sm:py-10">
      <header className="flex items-center justify-between gap-4 border-b-2 border-[#252523] pb-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid aspect-square w-12 -rotate-[5deg] place-items-center border-2 border-[#252523] bg-[#f5c84c] font-mono text-xl font-black shadow-[3px_3px_0_#252523]"
          >
            10
          </span>
          <div>
            <p className="mb-1 font-mono text-[10px] font-bold tracking-[0.12em] text-[#6f6a60]">
              {translate(language, 'difficulty')}
            </p>
            <h1 className="m-0 text-3xl font-black tracking-tight">
              {translate(language, 'appTitle')}
            </h1>
          </div>
        </div>
        <p className="hidden max-w-52 text-right text-sm text-[#6f6a60] sm:block">
          {translate(language, 'tagline')}
        </p>
      </header>

      <section
        aria-label={translate(language, 'menuPlay')}
        className="mt-6 grid gap-5 sm:mt-8 lg:grid-cols-[minmax(0,1fr)_280px]"
      >
        <div className="border-2 border-[#252523] bg-[#fffdf8] p-5 shadow-[5px_5px_0_#252523] sm:p-7">
          <p className="mb-2 font-mono text-[11px] font-bold tracking-[0.12em] text-[#6f6a60]">
            {translate(language, 'campaignProgress')}
          </p>
          <h2 className="mb-6 text-2xl font-black leading-tight sm:text-4xl">
            {translate(language, 'tagline')}
          </h2>

          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" className={actionButton} onClick={onTutorial}>
              <span aria-hidden="true" className="mr-2">1.</span>
              {translate(language, 'menuTutorial')}
            </button>
            <button type="button" className={actionButton} onClick={onCampaign}>
              <span aria-hidden="true" className="mr-2">2.</span>
              {translate(language, 'menuCampaign')}
            </button>
            <button type="button" className={actionButton} onClick={onSandbox}>
              <span aria-hidden="true" className="mr-2">S</span>
              {translate(language, 'menuSandbox')}
            </button>
            <button type="button" className={actionButton} onClick={onArcade}>
              <span aria-hidden="true" className="mr-2">∞</span>
              {translate(language, 'menuArcade')}
            </button>
            <button
              type="button"
              className={actionButton}
              onClick={() => (onTowerUpgrades ?? onUpgrades)?.()}
            >
              <span aria-hidden="true" className="mr-2">+</span>
              {translate(language, 'menuUpgrades')}
            </button>
            <button type="button" className={actionButton} onClick={onSettings}>
              <span aria-hidden="true" className="mr-2">⚙</span>
              {translate(language, 'menuSettings')}
            </button>
          </div>
        </div>

        <fieldset className="h-fit border-2 border-[#252523] bg-[#f6f0df] p-4 shadow-[3px_3px_0_#252523]">
          <legend className="px-2 font-mono text-sm font-black">
            {translate(language, 'grade')}
          </legend>
          <div className="grid gap-2">
            {GRADES.map((option) => (
              <label
                key={option}
                className="flex min-h-12 cursor-pointer items-center gap-3 border-2 border-transparent px-3 py-2 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#236f92]"
              >
                <input
                  type="radio"
                  name="study-grade"
                  value={option}
                  checked={grade === option}
                  onChange={() => handleGrade(option)}
                  className="h-5 w-5 accent-[#252523]"
                />
                <span className="font-bold">{translate(language, gradeLabel[option])}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </section>
    </main>
  )
}

export default MainMenu
