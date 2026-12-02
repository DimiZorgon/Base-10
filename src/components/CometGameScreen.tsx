import {
  ArrowLeft,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { t } from '../data/i18n'
import type { CometGameStats, CometSessionConfig } from '../data/types'
import { createAudioPlayer } from '../engine/audio'
import { renderCometSimulation } from '../engine/cometRenderer'
import {
  CometSimulation,
  PLAYFIELD_HEIGHT,
  PLAYFIELD_WIDTH,
  type CometSimulationConfig,
} from '../engine/cometSimulation'
import { getActiveProfile, useGameStore } from '../store/useGameStore'
import { ModalDialog } from './ModalDialog'
import { Numpad } from './Numpad'

export interface CometGameScreenProps {
  session: CometSessionConfig
  onExit: () => void
  onReplay: () => void
  onNext?: () => void
  hasNext?: boolean
  onFinishMultiplayerTurn?: (stats: CometGameStats) => void
}

function buildSimConfig(
  session: CometSessionConfig,
  onAudio: CometSimulationConfig['onAudio'],
  adaptiveDefault: boolean,
): CometSimulationConfig {
  if (session.kind === 'academy') {
    const { lesson } = session
    return {
      options: lesson.options,
      initialSpeed: lesson.speed,
      speedupFactor: 1.08,
      maxSpeed: 3.5,
      maxComets: lesson.maxComets,
      extraCometsPerWave: 1,
      allowSpeedup: lesson.allowSpeedup,
      useFeedback: lesson.useFeedback && adaptiveDefault,
      onAudio,
    }
  }
  if (session.kind === 'arcade') {
    const { preset } = session
    return {
      options: preset.options,
      initialSpeed: preset.speed,
      speedupFactor: preset.speedupFactor,
      maxSpeed: preset.maxSpeed,
      maxComets: preset.maxComets,
      extraCometsPerWave: preset.extraCometsPerWave,
      allowSpeedup: true,
      useFeedback: preset.useFeedback && adaptiveDefault,
      onAudio,
    }
  }
  if (session.kind === 'campaign') {
    const { stage } = session
    return {
      options: stage.options,
      initialSpeed: stage.speed,
      speedupFactor: 1.1,
      maxSpeed: 4.5,
      maxComets: stage.maxComets,
      extraCometsPerWave: 1,
      allowSpeedup: true,
      useFeedback: stage.useFeedback && adaptiveDefault,
      onAudio,
    }
  }
  if (session.kind === 'custom') {
    const { custom } = session
    return {
      options: custom.options,
      initialSpeed: custom.speed,
      speedupFactor: 1.12,
      maxSpeed: 6.0,
      maxComets: custom.maxComets,
      extraCometsPerWave: 1,
      allowSpeedup: custom.allowSpeedup,
      useFeedback: custom.useFeedback,
      onAudio,
    }
  }

  // Multiplayer turn: crisp 15-comet round using preset difficulty
  const { preset } = session
  return {
    options: {
      ...preset.options,
      totalQuestions: 15,
      fractionOfWrongToRepeat: 0,
    },
    initialSpeed: preset.speed + (session.currentRound - 1) * 0.14,
    speedupFactor: 1.1,
    maxSpeed: preset.maxSpeed,
    maxComets: preset.maxComets,
    extraCometsPerWave: 1,
    allowSpeedup: false,
    useFeedback: false,
    onAudio,
  }
}

export function CometGameScreen({
  session,
  onExit,
  onReplay,
  onNext,
  hasNext = false,
  onFinishMultiplayerTurn,
}: CometGameScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const muted = useGameStore((s) => s.muted)
  const setMuted = useGameStore((s) => s.setMuted)
  const numpadMode = useGameStore((s) => s.numpadMode)
  const adaptiveDefault = useGameStore((s) => s.adaptiveSpeedDefault)
  const profiles = useGameStore((s) => s.profiles)
  const activeProfileId = useGameStore((s) => s.activeProfileId)
  const recordLessonResult = useGameStore((s) => s.recordLessonResult)
  const recordCampaignStage = useGameStore((s) => s.recordCampaignStage)
  const recordArcadeScore = useGameStore((s) => s.recordArcadeScore)

  const profile = getActiveProfile({ profiles, activeProfileId })

  const audioRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null)
  if (!audioRef.current) {
    audioRef.current = createAudioPlayer()
  }

  useEffect(() => {
    audioRef.current?.setMuted(muted)
  }, [muted])

  const simRef = useRef<CometSimulation | null>(null)
  if (!simRef.current) {
    simRef.current = new CometSimulation(
      buildSimConfig(
        session,
        (cue, combo) => audioRef.current?.play(cue, combo),
        adaptiveDefault,
      ),
    )
  }

  const canvasRef = useRef<HTMLCanvasElement>(null)
  const recordedRef = useRef(false)

  const [inputValue, setInputValue] = useState('')
  const [inputShake, setInputShake] = useState(false)
  const [paused, setPaused] = useState(false)
  const [desktopNumpadOpen, setDesktopNumpadOpen] = useState(() => numpadMode !== 'hidden')
  const [endStats, setEndStats] = useState<CometGameStats | null>(null)
  const [hallName, setHallName] = useState(profile.name)
  const [hallSaved, setHallSaved] = useState(false)
  const [hud, setHud] = useState({
    score: 0,
    wave: 1,
    combo: 0,
    basesRemaining: 4,
    remaining: simRef.current.remainingQuestions,
    total: simRef.current.totalQuestions,
  })

  const allowNegative = useMemo(() => {
    if (session.kind === 'academy') return session.lesson.options.allowNegatives
    if (session.kind === 'arcade') return session.preset.options.allowNegatives
    if (session.kind === 'campaign') return session.stage.options.allowNegatives
    if (session.kind === 'custom') return session.custom.options.allowNegatives
    return session.preset.options.allowNegatives
  }, [session])

  const sessionTitle = useMemo(() => {
    if (session.kind === 'academy') return session.lesson.title[locale]
    if (session.kind === 'arcade') return session.preset.title[locale]
    if (session.kind === 'campaign') return session.stage.title[locale]
    if (session.kind === 'custom') return t(locale, 'modeCustomTitle')
    const player = session.activePlayers[session.currentPlayerIndex] ?? ''
    return `${player} · R${session.currentRound}`
  }, [locale, session])

  const handleDigit = useCallback((digit: string) => {
    void audioRef.current?.unlock()
    setInputValue((prev) => {
      if (prev.length >= 6) return prev
      if (prev === '0') return digit
      if (prev === '-0') return `-${digit}`
      return `${prev}${digit}`
    })
  }, [])

  const handleToggleNegative = useCallback(() => {
    if (!allowNegative) return
    setInputValue((prev) => (prev.startsWith('-') ? prev.slice(1) : `-${prev}`))
  }, [allowNegative])

  const handleBackspace = useCallback(() => {
    setInputValue((prev) => prev.slice(0, -1))
  }, [])

  const handleClear = useCallback(() => {
    setInputValue('')
  }, [])

  const handleSubmit = useCallback(() => {
    const sim = simRef.current
    if (!sim || sim.status !== 'playing') return
    void audioRef.current?.unlock()
    const trimmed = inputValue.trim()
    if (!trimmed || trimmed === '-') return

    const res = sim.submitAnswer(trimmed)
    setInputValue('')
    if (!res.matched) {
      setInputShake(true)
      setTimeout(() => setInputShake(false), 280)
    }
  }, [inputValue])

  const resumeGame = useCallback(() => {
    const sim = simRef.current
    if (!sim || sim.status === 'won' || sim.status === 'lost') return
    sim.setPaused(false)
    setPaused(false)
  }, [])

  const togglePause = useCallback(() => {
    const sim = simRef.current
    if (!sim || sim.status === 'won' || sim.status === 'lost') return
    const next = sim.status !== 'paused'
    sim.setPaused(next)
    setPaused(next)
  }, [])

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault()
        handleDigit(e.key)
        return
      }
      if (e.key === '-' || e.key === 'Subtract') {
        e.preventDefault()
        handleToggleNegative()
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        handleBackspace()
        return
      }
      if (e.key === 'Delete') {
        e.preventDefault()
        handleClear()
        return
      }
      if (e.key === 'Enter') {
        e.preventDefault()
        handleSubmit()
        return
      }
      if (e.key === ' ' || e.key === 'Escape') {
        if (!endStats) {
          e.preventDefault()
          togglePause()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [endStats, handleBackspace, handleClear, handleDigit, handleSubmit, handleToggleNegative, togglePause])

  // Main animation loop
  useEffect(() => {
    let rafId = 0
    let lastTime = performance.now()
    let hudAccumulator = 0
    const reduceMotionQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000))
      lastTime = now

      const sim = simRef.current
      if (sim) {
        sim.step(dt)

        const canvas = canvasRef.current
        if (canvas) {
          const dpr = Math.min(2, window.devicePixelRatio || 1)
          const targetW = Math.round(PLAYFIELD_WIDTH * dpr)
          const targetH = Math.round(PLAYFIELD_HEIGHT * dpr)
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW
            canvas.height = targetH
          }
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.save()
            ctx.scale(dpr, dpr)
            renderCometSimulation(ctx, sim, reduceMotionQuery?.matches ?? false)
            ctx.restore()
          }
        }

        hudAccumulator += dt
        if (hudAccumulator >= 0.08 || sim.status === 'won' || sim.status === 'lost') {
          hudAccumulator = 0
          setHud({
            score: sim.score,
            wave: sim.wave,
            combo: sim.combo,
            basesRemaining: sim.bases.filter((b) => b.state !== 'destroyed').length,
            remaining: sim.remainingQuestions,
            total: sim.totalQuestions,
          })
        }

        if ((sim.status === 'won' || sim.status === 'lost') && !recordedRef.current) {
          recordedRef.current = true
          const stats = sim.getStats()
          setEndStats(stats)

          if (session.kind === 'academy' && stats.won) {
            recordLessonResult(session.lesson.id, stats)
          } else if (session.kind === 'campaign' && stats.won) {
            const isFinal = session.stageIndex >= session.chapter.stages.length - 1
            recordCampaignStage(session.chapter.id, session.stage.id, isFinal)
          }
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [recordCampaignStage, recordLessonResult, session])

  const showNumpad = numpadMode !== 'hidden'

  return (
    <div className="notebook-paper safe-area-shell flex min-h-dvh flex-col gap-1.5 px-1.5 py-1.5 sm:gap-2.5 sm:px-4 sm:py-2.5">
      {/* Slim single-row HUD on mobile, full HUD on PC */}
      <header className="neo-card flex flex-nowrap items-center justify-between gap-1.5 px-2 py-1 sm:gap-2 sm:px-3 sm:py-2">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onExit}
            aria-label={t(locale, 'quit')}
            className="neo-btn px-2 py-1 text-xs sm:px-2.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t(locale, 'quit')}</span>
          </button>
          <span className="hidden truncate font-display text-sm font-bold md:inline sm:text-base">
            {sessionTitle}
          </span>
        </div>

        <div className="flex min-w-0 flex-nowrap items-center gap-1 overflow-x-auto font-mono text-[11px] font-extrabold sm:gap-2 sm:text-sm">
          <span className="neo-card-sm shrink-0 bg-[#fef9c3] px-1.5 py-0.5 sm:px-2.5 sm:py-1">
            <span className="hidden sm:inline">{t(locale, 'scoreLabel')}: </span>
            {hud.score}
          </span>
          <span className="neo-card-sm shrink-0 bg-[#dbeafe] px-1.5 py-0.5 sm:px-2.5 sm:py-1">
            V{hud.wave}
          </span>
          {hud.combo > 1 && (
            <span className="neo-card-sm shrink-0 bg-[#ffedd5] px-1.5 py-0.5 text-[#ea580c] sm:px-2.5 sm:py-1">
              ×{hud.combo}
            </span>
          )}
          <span className="neo-card-sm flex shrink-0 items-center gap-1 bg-[#dcfce7] px-1.5 py-0.5 sm:px-2.5 sm:py-1">
            <Shield className="h-3 w-3 text-[#16a34a] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>{hud.basesRemaining}/4</span>
          </span>
          {hud.remaining !== null && (
            <span className="neo-card-sm shrink-0 bg-white px-1.5 py-0.5 sm:px-2.5 sm:py-1">
              <span className="hidden sm:inline">{t(locale, 'remainingLabel')}: </span>
              {hud.remaining}
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {showNumpad && (
            <button
              type="button"
              onClick={() => setDesktopNumpadOpen((v) => !v)}
              aria-label={t(locale, 'toggleNumpad')}
              className="neo-btn hidden px-2.5 py-1 text-xs lg:inline-flex"
            >
              <Keyboard className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, desktopNumpadOpen ? 'hideNumpad' : 'showNumpad')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setMuted(!muted)}
            aria-label={t(locale, muted ? 'soundOff' : 'soundOn')}
            className="neo-btn px-1.5 py-1 sm:px-2"
          >
            {muted ? (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={togglePause}
            aria-label={t(locale, paused ? 'resume' : 'pause')}
            className="neo-btn bg-[#fef08a] px-2 py-1 text-xs sm:px-2.5"
          >
            {paused ? (
              <Play className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Pause className="h-4 w-4" aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{t(locale, paused ? 'resume' : 'pause')}</span>
          </button>
        </div>
      </header>

      {/* Main Playfield + Numpad */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:justify-center lg:gap-4">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
          <div className="neo-card flex w-full max-w-[1280px] items-center justify-center overflow-hidden bg-[#faf7f0] p-0.5 sm:p-1.5">
            <canvas
              ref={canvasRef}
              className="block aspect-[16/10] max-h-[calc(100dvh-6.25rem)] w-full max-w-full rounded-lg object-contain"
            />
          </div>

          {/* Compact answer readout bar when desktop numpad is hidden */}
          <div
            className={`neo-card mx-auto hidden w-full max-w-md items-center justify-between gap-2 bg-white px-4 py-1.5 ${
              showNumpad && desktopNumpadOpen ? 'lg:hidden' : 'lg:flex'
            }`}
          >
            <span className="font-mono text-sm font-bold text-[var(--muted)]">
              {t(locale, 'typeAnswerPlaceholder')}
            </span>
            <span
              className={`font-mono text-2xl font-extrabold ${
                inputShake ? 'animate-comic-shake text-[var(--red)]' : ''
              }`}
            >
              {inputValue || '—'}
            </span>
          </div>
        </div>

        {showNumpad ? (
          <aside
            className={`neo-card w-full shrink-0 bg-white p-2.5 sm:p-3 lg:w-72 ${
              desktopNumpadOpen ? '' : 'lg:hidden'
            }`}
          >
            <Numpad
              value={inputValue}
              locale={locale}
              allowNegative={allowNegative}
              compact
              shake={inputShake}
              onKeyTap={() => {
                void audioRef.current?.unlock()
                audioRef.current?.play('click')
              }}
              onDigit={handleDigit}
              onToggleNegative={handleToggleNegative}
              onBackspace={handleBackspace}
              onClear={handleClear}
              onSubmit={handleSubmit}
            />
          </aside>
        ) : (
          <div className="neo-card mx-auto flex w-full max-w-sm items-center justify-between gap-2 bg-white px-4 py-2 lg:hidden">
            <span className="font-mono text-sm font-bold text-[var(--muted)]">
              {t(locale, 'typeAnswerPlaceholder')}
            </span>
            <span
              className={`font-mono text-2xl font-extrabold ${
                inputShake ? 'animate-comic-shake text-[var(--red)]' : ''
              }`}
            >
              {inputValue || '—'}
            </span>
          </div>
        )}
      </div>

      {/* Pause Modal */}
      <ModalDialog
        open={paused && endStats === null}
        onClose={resumeGame}
        title={t(locale, 'gamePaused')}
        closeLabel={t(locale, 'resume')}
      >
        <div className="space-y-4">
          <p className="text-sm font-semibold text-[var(--muted)]">{t(locale, 'pauseHint')}</p>
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" onClick={onExit} className="neo-btn bg-[#fee2e2] px-4 text-sm">
              {t(locale, 'quit')}
            </button>
            <button type="button" onClick={onReplay} className="neo-btn px-4 text-sm">
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'replay')}</span>
            </button>
            <button type="button" onClick={resumeGame} className="neo-btn bg-[#4ade80] px-4 text-sm">
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{t(locale, 'resume')}</span>
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* End Game Modal */}
      <ModalDialog
        open={endStats !== null}
        onClose={onExit}
        lightDismiss={false}
        title={
          endStats?.won
            ? t(locale, 'victoryTitle')
            : session.kind === 'arcade'
              ? `${session.preset.title[locale]} — ${endStats?.score ?? 0}`
              : t(locale, 'defeatTitle')
        }
        closeLabel={t(locale, 'close')}
      >
        {endStats && (
          <div className="space-y-4">
            {session.kind === 'academy' && endStats.won && (
              <div className="flex items-center justify-center gap-2 py-1">
                {[1, 2, 3].map((n) => (
                  <Star
                    key={n}
                    className={`h-9 w-9 ${
                      n <= endStats.starsEarned
                        ? 'fill-[#facc15] text-[var(--ink)]'
                        : 'fill-transparent text-[var(--line)]'
                    }`}
                    aria-hidden="true"
                  />
                ))}
              </div>
            )}

            {session.kind === 'campaign' && endStats.won && (
              <div className="neo-card-sm bg-[#dcfce7] p-3 text-sm font-bold">
                {session.stageIndex >= session.chapter.stages.length - 1
                  ? session.chapter.victoryText[locale]
                  : session.stage.missionBrief[locale]}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              <div className="neo-card-sm bg-[#fef9c3] p-2.5">
                <div className="eyebrow">{t(locale, 'scoreLabel')}</div>
                <div className="font-mono text-lg font-extrabold">{endStats.score}</div>
              </div>
              <div className="neo-card-sm bg-[#dbeafe] p-2.5">
                <div className="eyebrow">{t(locale, 'accuracyLabel')}</div>
                <div className="font-mono text-lg font-extrabold">{endStats.accuracy}%</div>
              </div>
              <div className="neo-card-sm bg-[#dcfce7] p-2.5">
                <div className="eyebrow">{t(locale, 'basesSavedStat')}</div>
                <div className="font-mono text-lg font-extrabold">{endStats.basesRemaining}/4</div>
              </div>
              <div className="neo-card-sm bg-[#ffedd5] p-2.5">
                <div className="eyebrow">{t(locale, 'bestComboStat')}</div>
                <div className="font-mono text-lg font-extrabold">×{endStats.bestCombo}</div>
              </div>
              <div className="neo-card-sm bg-[#f3e8ff] p-2.5">
                <div className="eyebrow">{t(locale, 'multiKillsStat')}</div>
                <div className="font-mono text-lg font-extrabold">{endStats.multiKills}</div>
              </div>
              <div className="neo-card-sm bg-white p-2.5">
                <div className="eyebrow">{t(locale, 'correctWrongStat')}</div>
                <div className="font-mono text-lg font-extrabold">
                  {endStats.correctAnswers} / {endStats.wrongAnswers}
                </div>
              </div>
            </div>

            {session.kind === 'arcade' && endStats.score > 0 && !hallSaved && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  recordArcadeScore(
                    session.preset.id,
                    hallName,
                    endStats.score,
                    endStats.wave,
                    endStats.accuracy,
                  )
                  setHallSaved(true)
                }}
                className="neo-card-sm space-y-2 bg-[#fef9c3] p-3"
              >
                <div className="flex items-center gap-2 font-bold">
                  <Trophy className="h-4 w-4 text-[#ca8a04]" aria-hidden="true" />
                  <span>{t(locale, 'newHighScoreTitle')}</span>
                </div>
                <label htmlFor="hall-of-fame-name" className="block text-xs font-semibold">
                  {t(locale, 'enterHallName')}
                </label>
                <div className="flex gap-2">
                  <input
                    id="hall-of-fame-name"
                    name="hallName"
                    type="text"
                    maxLength={24}
                    value={hallName}
                    onChange={(e) => setHallName(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border-2 border-[var(--ink)] bg-white px-3 py-1.5 text-sm font-bold"
                  />
                  <button type="submit" className="neo-btn bg-[#4ade80] px-3 text-xs">
                    {t(locale, 'saveScore')}
                  </button>
                </div>
              </form>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              {session.kind === 'multiplayer' && onFinishMultiplayerTurn ? (
                <button
                  type="button"
                  onClick={() => onFinishMultiplayerTurn(endStats)}
                  className="neo-btn bg-[#4ade80] px-4 text-sm"
                >
                  <span>{t(locale, 'confirm')} →</span>
                </button>
              ) : (
                <>
                  <button type="button" onClick={onExit} className="neo-btn px-4 text-sm">
                    {t(locale, 'menu')}
                  </button>
                  <button type="button" onClick={onReplay} className="neo-btn bg-[#fef08a] px-4 text-sm">
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    <span>{t(locale, 'replay')}</span>
                  </button>
                  {hasNext && onNext && endStats.won && (
                    <button
                      type="button"
                      onClick={onNext}
                      className="neo-btn bg-[#4ade80] px-4 text-sm"
                    >
                      <span>
                        {session.kind === 'campaign'
                          ? t(locale, 'nextStage')
                          : t(locale, 'nextLesson')}{' '}
                        →
                      </span>
                    </button>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
