import { Trophy } from 'lucide-react'
import { useState } from 'react'
import { ARCADE_PRESETS } from '../data/arcade'
import { t } from '../data/i18n'
import type { ArcadeDifficulty } from '../data/types'
import { useGameStore } from '../store/useGameStore'
import { ModalDialog } from './ModalDialog'

export interface HallOfFameModalProps {
  open: boolean
  initialDifficulty?: ArcadeDifficulty | 'all'
  onClose: () => void
}

export function HallOfFameModal({
  open,
  initialDifficulty = 'all',
  onClose,
}: HallOfFameModalProps) {
  const locale = useGameStore((s) => s.locale)
  const highScores = useGameStore((s) => s.highScores)
  const [filter, setFilter] = useState<ArcadeDifficulty | 'all'>(initialDifficulty)

  const filtered = highScores
    .filter((entry) => filter === 'all' || entry.difficulty === filter)
    .sort((a, b) => b.score - a.score)
    .slice(0, 20)

  return (
    <ModalDialog
      open={open}
      onClose={onClose}
      title={t(locale, 'hallTitle')}
      closeLabel={t(locale, 'close')}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`neo-btn px-2.5 py-1 text-xs ${filter === 'all' ? 'bg-[#facc15]' : ''}`}
          >
            {t(locale, 'allDifficulties')}
          </button>
          {ARCADE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => setFilter(preset.id)}
              className={`neo-btn px-2.5 py-1 text-xs ${
                filter === preset.id ? 'bg-[#facc15]' : ''
              }`}
            >
              {preset.title[locale]}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="neo-card-sm flex flex-col items-center gap-2 bg-[var(--paper-tint)] p-6 text-center">
            <Trophy className="h-8 w-8 text-[var(--muted)]" aria-hidden="true" />
            <p className="text-sm font-semibold text-[var(--muted)]">{t(locale, 'noScoresYet')}</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border-2 border-[var(--ink)] bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b-2 border-[var(--ink)] bg-[var(--paper-tint)] font-mono text-xs uppercase">
                <tr>
                  <th className="px-3 py-2">{t(locale, 'rankCol')}</th>
                  <th className="px-3 py-2">{t(locale, 'pilotCol')}</th>
                  <th className="px-3 py-2">{t(locale, 'difficultyCol')}</th>
                  <th className="px-3 py-2">{t(locale, 'scoreCol')}</th>
                  <th className="px-3 py-2">{t(locale, 'waveCol')}</th>
                  <th className="px-3 py-2">{t(locale, 'accuracyCol')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((entry, idx) => {
                  const preset = ARCADE_PRESETS.find((p) => p.id === entry.difficulty)
                  return (
                    <tr key={entry.id} className="border-b border-[var(--line)] last:border-b-0">
                      <td className="px-3 py-2 font-mono font-bold">#{idx + 1}</td>
                      <td className="px-3 py-2 font-bold">{entry.playerName}</td>
                      <td className="px-3 py-2 text-xs font-semibold">
                        {preset?.title[locale] ?? entry.difficulty}
                      </td>
                      <td className="px-3 py-2 font-mono font-extrabold text-[var(--blue)]">
                        {entry.score}
                      </td>
                      <td className="px-3 py-2 font-mono">{entry.wave}</td>
                      <td className="px-3 py-2 font-mono">{entry.accuracy}%</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </ModalDialog>
  )
}
