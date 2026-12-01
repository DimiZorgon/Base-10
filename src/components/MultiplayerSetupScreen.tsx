import { ArrowLeft, Play, Users } from 'lucide-react'
import { useState } from 'react'
import { ARCADE_PRESETS } from '../data/arcade'
import { t } from '../data/i18n'
import type { ArcadeDifficulty, MultiplayerConfig, MultiplayerMode } from '../data/types'
import { useGameStore } from '../store/useGameStore'

export interface MultiplayerSetupScreenProps {
  onBack: () => void
  onStartMultiplayer: (config: MultiplayerConfig) => void
}

export function MultiplayerSetupScreen({
  onBack,
  onStartMultiplayer,
}: MultiplayerSetupScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const [mode, setMode] = useState<MultiplayerMode>('scoreSweep')
  const [difficulty, setDifficulty] = useState<ArcadeDifficulty>('scout')
  const [playerCount, setPlayerCount] = useState(2)
  const [rounds, setRounds] = useState(3)
  const [names, setNames] = useState(['Pilote 1', 'Pilote 2', 'Pilote 3', 'Pilote 4'])

  const activePlayers = names
    .slice(0, playerCount)
    .map((n, idx) => n.trim() || t(locale, 'multiPlayerPlaceholder', { num: idx + 1 }))

  return (
    <div className="notebook-paper safe-area-shell min-h-dvh">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-2 py-4 sm:px-6 sm:py-6">
        <header className="neo-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <button type="button" onClick={onBack} className="neo-btn px-3 text-sm">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'back')}</span>
            </button>
            <div>
              <h1 className="text-xl font-bold sm:text-2xl">{t(locale, 'multiTitle')}</h1>
              <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                {t(locale, 'multiSubtitle')}
              </p>
            </div>
          </div>
        </header>

        <div className="neo-card space-y-5 bg-white p-5">
          <div>
            <h2 className="text-base font-bold">{t(locale, 'multiModeLabel')}</h2>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setMode('scoreSweep')}
                className={`neo-card-sm p-3.5 text-left ${
                  mode === 'scoreSweep' ? 'bg-[#dcfce7]' : 'bg-white'
                }`}
              >
                <div className="font-bold">{t(locale, 'multiScoreSweep')}</div>
                <p className="mt-1 text-xs font-medium text-[var(--muted)]">
                  {t(locale, 'multiScoreSweepDesc')}
                </p>
              </button>
              <button
                type="button"
                onClick={() => setMode('elimination')}
                className={`neo-card-sm p-3.5 text-left ${
                  mode === 'elimination' ? 'bg-[#fee2e2]' : 'bg-white'
                }`}
              >
                <div className="font-bold">{t(locale, 'multiElimination')}</div>
                <p className="mt-1 text-xs font-medium text-[var(--muted)]">
                  {t(locale, 'multiEliminationDesc')}
                </p>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <span className="block text-sm font-bold">{t(locale, 'multiPlayersCount')}</span>
              <div className="mt-2 flex gap-2">
                {[2, 3, 4].map((count) => (
                  <button
                    key={count}
                    type="button"
                    onClick={() => setPlayerCount(count)}
                    className={`neo-btn flex-1 font-mono ${
                      playerCount === count ? 'bg-[#facc15]' : 'bg-white'
                    }`}
                  >
                    <Users className="h-4 w-4" aria-hidden="true" />
                    <span>{count}</span>
                  </button>
                ))}
              </div>
            </div>

            {mode === 'scoreSweep' && (
              <div>
                <span className="block text-sm font-bold">{t(locale, 'multiRoundsCount')}</span>
                <div className="mt-2 flex gap-2">
                  {[2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRounds(r)}
                      className={`neo-btn flex-1 font-mono ${
                        rounds === r ? 'bg-[#dbeafe]' : 'bg-white'
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div>
            <span className="block text-sm font-bold">{t(locale, 'multiDifficultyLabel')}</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {ARCADE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setDifficulty(preset.id)}
                  className="neo-btn px-3 py-1.5 text-xs"
                  style={{
                    backgroundColor: difficulty === preset.id ? preset.accentBg : '#ffffff',
                  }}
                >
                  {preset.title[locale]}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {Array.from({ length: playerCount }, (_, idx) => (
              <label key={idx} className="block">
                <span className="eyebrow">{t(locale, 'multiPlayerPlaceholder', { num: idx + 1 })}</span>
                <input
                  type="text"
                  maxLength={20}
                  value={names[idx]}
                  onChange={(e) => {
                    const next = [...names]
                    next[idx] = e.target.value
                    setNames(next)
                  }}
                  className="w-full rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] px-3 py-2 text-sm font-bold"
                />
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() =>
                onStartMultiplayer({
                  mode,
                  difficulty,
                  rounds,
                  players: activePlayers,
                })
              }
              className="neo-btn bg-[#4ade80] px-5 text-sm"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'start')}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
