import { ArrowLeft, Play, Trophy } from 'lucide-react'
import { ARCADE_PRESETS } from '../data/arcade'
import { t } from '../data/i18n'
import type { ArcadePreset } from '../data/types'
import { useGameStore } from '../store/useGameStore'

export interface ArcadeScreenProps {
  onBack: () => void
  onStartArcade: (preset: ArcadePreset) => void
  onOpenHallOfFame: () => void
}

export function ArcadeScreen({ onBack, onStartArcade, onOpenHallOfFame }: ArcadeScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const highScores = useGameStore((s) => s.highScores)

  return (
    <div className="notebook-paper safe-area-shell min-h-dvh">
      <div className="mx-auto flex max-w-5xl flex-col gap-4 px-2 py-4 sm:px-6 sm:py-6">
        <header className="neo-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="neo-btn px-3 text-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'back')}</span>
            </button>
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">{t(locale, 'arcadeTitle')}</h1>
              <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                {t(locale, 'arcadeSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenHallOfFame}
            className="neo-btn bg-[#fef9c3] px-3 text-sm"
          >
            <Trophy className="h-4 w-4 text-[#ca8a04]" aria-hidden="true" />
            <span>{t(locale, 'hallOfFame')}</span>
          </button>
        </header>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {ARCADE_PRESETS.map((preset) => {
            const topScore = highScores
              .filter((h) => h.difficulty === preset.id)
              .sort((a, b) => b.score - a.score)[0]
            return (
              <article
                key={preset.id}
                className="neo-card flex flex-col justify-between gap-4 p-5"
                style={{ backgroundColor: preset.accentBg }}
              >
                <div>
                  <span
                    className="inline-block rounded-md border-2 border-[var(--ink)] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white"
                    style={{ backgroundColor: preset.badgeColor }}
                  >
                    {preset.title[locale]}
                  </span>
                  <h2 className="mt-2.5 text-lg font-bold">{preset.title[locale]}</h2>
                  <p className="mt-1 text-sm font-medium text-[var(--muted)]">
                    {preset.subtitle[locale]}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 border-t-2 border-[var(--ink)]/15 pt-3">
                  <div className="font-mono text-xs font-bold">
                    {topScore ? (
                      <span>
                        🏆 {topScore.playerName}: {topScore.score}
                      </span>
                    ) : (
                      <span className="text-[var(--muted)]">{t(locale, 'noScoresYet')}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartArcade(preset)}
                    className="neo-btn bg-white px-3 text-sm"
                  >
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>{t(locale, 'play')}</span>
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </div>
  )
}
