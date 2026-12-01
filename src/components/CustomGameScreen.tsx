import { ArrowLeft, Play, RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'
import { t } from '../data/i18n'
import type { CustomGameConfig, MathOptions, QuestionFormat } from '../data/types'
import { generateQuestion } from '../engine/mathcards'
import { useGameStore } from '../store/useGameStore'

export interface CustomGameScreenProps {
  onBack: () => void
  onStartCustom: (config: CustomGameConfig) => void
}

export function CustomGameScreen({ onBack, onStartCustom }: CustomGameScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const storedConfig = useGameStore((s) => s.customConfig)
  const updateCustomConfig = useGameStore((s) => s.updateCustomConfig)

  const [config, setConfig] = useState<CustomGameConfig>(storedConfig)
  const [previewSeed, setPreviewSeed] = useState(0)

  const hasAnyOp =
    config.options.allowTyping ||
    config.options.allowAddition ||
    config.options.allowSubtraction ||
    config.options.allowMultiplication ||
    config.options.allowDivision ||
    config.options.allowOrderOfOps

  const samples = useMemo(() => {
    void previewSeed
    return Array.from({ length: 6 }, (_, i) =>
      generateQuestion(config.options, `preview-${previewSeed}-${i}`, i === 5),
    )
  }, [config.options, previewSeed])

  const patchOptions = (patch: Partial<MathOptions>) => {
    setConfig((prev) => ({
      ...prev,
      options: {
        ...prev.options,
        ...patch,
      },
    }))
  }

  const toggleFormat = (fmt: QuestionFormat) => {
    const current = config.options.formats
    const exists = current.includes(fmt)
    if (exists && current.length === 1) return
    const next = exists ? current.filter((f) => f !== fmt) : [...current, fmt]
    patchOptions({ formats: next })
  }

  const handleRangeMax = (val: number) => {
    const safe = Math.max(2, Math.min(100, val))
    patchOptions({
      maxAddend: safe,
      maxSubtrahend: safe,
      maxMultiplier: Math.min(20, safe),
      maxDivisor: Math.min(15, safe),
      maxQuotient: Math.min(20, safe),
      maxTyping: safe,
    })
  }

  const handleLaunch = () => {
    if (!hasAnyOp) return
    updateCustomConfig(config)
    onStartCustom(config)
  }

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
              <h1 className="text-xl font-bold sm:text-2xl">{t(locale, 'customTitle')}</h1>
              <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                {t(locale, 'customSubtitle')}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={!hasAnyOp}
            onClick={handleLaunch}
            className="neo-btn bg-[#4ade80] px-4 text-sm"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, 'start')}</span>
          </button>
        </header>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Operations & Formats */}
          <section className="neo-card space-y-4 bg-white p-4">
            <div>
              <h2 className="text-base font-bold">{t(locale, 'operationsSection')}</h2>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(
                  [
                    ['allowTyping', 'opTyping'],
                    ['allowAddition', 'opAddition'],
                    ['allowSubtraction', 'opSubtraction'],
                    ['allowMultiplication', 'opMultiplication'],
                    ['allowDivision', 'opDivision'],
                    ['allowNegatives', 'opNegatives'],
                    ['allowOrderOfOps', 'opOrderOfOps'],
                  ] as const
                ).map(([field, labelKey]) => (
                  <label
                    key={field}
                    className="neo-card-sm flex cursor-pointer items-center justify-between gap-2 bg-[var(--paper-card)] px-3 py-2 text-sm font-bold"
                  >
                    <span>{t(locale, labelKey)}</span>
                    <input
                      type="checkbox"
                      checked={config.options[field]}
                      onChange={(e) => {
                        const checked = e.target.checked
                        if (field === 'allowNegatives') {
                          const minVal = checked ? -Math.min(20, config.options.maxAddend) : 0
                          patchOptions({
                            allowNegatives: checked,
                            minAddend: minVal,
                            minSubtrahend: minVal,
                            minMultiplier: checked ? -10 : 0,
                            minQuotient: checked ? -10 : 0,
                            minTyping: minVal,
                          })
                        } else {
                          patchOptions({ [field]: checked })
                        }
                      }}
                      className="h-4 w-4 accent-[var(--blue)]"
                    />
                  </label>
                ))}
              </div>
              {!hasAnyOp && (
                <p className="mt-2 rounded border border-[var(--red)] bg-[#fee2e2] px-2.5 py-1.5 text-xs font-bold text-[var(--red)]">
                  {t(locale, 'selectAtLeastOneOp')}
                </p>
              )}
            </div>

            <div>
              <h2 className="text-base font-bold">{t(locale, 'formatsSection')}</h2>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    ['answerLast', 'formatLast'],
                    ['answerMiddle', 'formatMiddle'],
                    ['answerFirst', 'formatFirst'],
                  ] as const
                ).map(([fmt, key]) => {
                  const active = config.options.formats.includes(fmt)
                  return (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => toggleFormat(fmt)}
                      className={`neo-btn px-3 py-1.5 text-xs ${
                        active ? 'bg-[#fef08a]' : 'bg-white'
                      }`}
                    >
                      {t(locale, key)}
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          {/* Ranges & Physics */}
          <section className="neo-card space-y-3 bg-white p-4">
            <h2 className="text-base font-bold">{t(locale, 'rangesSection')}</h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold">
                <span>{t(locale, 'maxNumberLabel')}: {config.options.maxAddend}</span>
                <input
                  type="range"
                  min={5}
                  max={99}
                  value={config.options.maxAddend}
                  onChange={(e) => handleRangeMax(Number(e.target.value))}
                  className="mt-1 w-full accent-[var(--blue)]"
                />
              </label>

              <label className="block text-xs font-bold">
                <span>{t(locale, 'speedLabel')}: {config.speed.toFixed(2)}×</span>
                <input
                  type="range"
                  min={0.6}
                  max={2.0}
                  step={0.05}
                  value={config.speed}
                  onChange={(e) => setConfig({ ...config, speed: Number(e.target.value) })}
                  className="mt-1 w-full accent-[var(--blue)]"
                />
              </label>

              <label className="block text-xs font-bold">
                <span>{t(locale, 'maxCometsLabel')}: {config.maxComets}</span>
                <input
                  type="range"
                  min={3}
                  max={14}
                  value={config.maxComets}
                  onChange={(e) => setConfig({ ...config, maxComets: Number(e.target.value) })}
                  className="mt-1 w-full accent-[var(--blue)]"
                />
              </label>

              <label className="block text-xs font-bold">
                <span>{t(locale, 'totalQuestionsLabel')}</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={config.options.totalQuestions ?? 0}
                  onChange={(e) => {
                    const n = Math.max(0, Math.min(200, Number(e.target.value) || 0))
                    patchOptions({ totalQuestions: n === 0 ? null : n })
                  }}
                  className="mt-1 w-full rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-card)] px-2.5 py-1.5 font-mono text-sm"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <label className="neo-card-sm flex cursor-pointer items-center justify-between gap-2 bg-[var(--paper-card)] px-3 py-2 text-xs font-bold">
                <span>{t(locale, 'adaptiveSpeedLabel')}</span>
                <input
                  type="checkbox"
                  checked={config.useFeedback}
                  onChange={(e) => setConfig({ ...config, useFeedback: e.target.checked })}
                  className="h-4 w-4 accent-[var(--blue)]"
                />
              </label>
              <label className="neo-card-sm flex cursor-pointer items-center justify-between gap-2 bg-[var(--paper-card)] px-3 py-2 text-xs font-bold">
                <span>{t(locale, 'allowSpeedupLabel')}</span>
                <input
                  type="checkbox"
                  checked={config.allowSpeedup}
                  onChange={(e) => setConfig({ ...config, allowSpeedup: e.target.checked })}
                  className="h-4 w-4 accent-[var(--blue)]"
                />
              </label>
            </div>
          </section>
        </div>

        {/* Live Preview */}
        <section className="neo-card bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-bold">{t(locale, 'previewSection')}</h2>
            <button
              type="button"
              onClick={() => setPreviewSeed((s) => s + 1)}
              className="neo-btn px-3 py-1 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t(locale, 'refreshPreview')}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {samples.map((sample) => (
              <div
                key={sample.id}
                className={`neo-card-sm px-3 py-2 font-mono text-sm font-extrabold ${
                  sample.isBonus ? 'bg-[#fef08a]' : 'bg-[#dbeafe]'
                }`}
              >
                {sample.prompt} <span className="text-[var(--muted)]">({sample.answer})</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
