import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  Heart,
  Keyboard,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from '../data/i18n'
import type { FactoroidsMode, FactoroidsStats } from '../data/types'
import { createAudioPlayer } from '../engine/audio'
import { renderFactoroidsSimulation } from '../engine/factoroidsRenderer'
import {
  FACTOR_HEIGHT,
  FACTOR_WIDTH,
  FactoroidsSimulation,
} from '../engine/factoroidsSimulation'
import { getActiveProfile, useGameStore } from '../store/useGameStore'
import { ModalDialog } from './ModalDialog'
import { Numpad } from './Numpad'

export interface FactoroidsScreenProps {
  initialMode?: FactoroidsMode
  onSelectMode?: (mode: FactoroidsMode | undefined) => void
  onBack: () => void
}

export function FactoroidsScreen({ initialMode, onSelectMode, onBack }: FactoroidsScreenProps) {
  const locale = useGameStore((s) => s.locale)
  const muted = useGameStore((s) => s.muted)
  const setMuted = useGameStore((s) => s.setMuted)
  const numpadMode = useGameStore((s) => s.numpadMode)
  const profiles = useGameStore((s) => s.profiles)
  const activeProfileId = useGameStore((s) => s.activeProfileId)
  const recordFactoroidsScore = useGameStore((s) => s.recordFactoroidsScore)

  const profile = getActiveProfile({ profiles, activeProfileId })

  const [mode, setModeState] = useState<FactoroidsMode | null>(initialMode ?? null)
  const setMode = useCallback(
    (next: FactoroidsMode | null) => {
      setModeState(next)
      onSelectMode?.(next ?? undefined)
    },
    [onSelectMode],
  )

  useEffect(() => {
    setModeState(initialMode ?? null)
  }, [initialMode])
  const [runKey, setRunKey] = useState(0)
  const [inputValue, setInputValue] = useState('')
  const [inputShake, setInputShake] = useState(false)
  const [paused, setPaused] = useState(false)
  const [desktopNumpadOpen, setDesktopNumpadOpen] = useState(() => numpadMode !== 'hidden')
  const [endStats, setEndStats] = useState<FactoroidsStats | null>(null)
  const [hud, setHud] = useState({ score: 0, wave: 1, lives: 3, asteroids: 0 })

  const audioRef = useRef<ReturnType<typeof createAudioPlayer> | null>(null)
  if (!audioRef.current) {
    audioRef.current = createAudioPlayer()
  }

  useEffect(() => {
    audioRef.current?.setMuted(muted)
  }, [muted])

  const simRef = useRef<FactoroidsSimulation | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const recordedRef = useRef(false)
  const keysHeld = useRef<{ left: boolean; right: boolean; thrust: boolean }>({
    left: false,
    right: false,
    thrust: false,
  })

  const syncShipControls = useCallback(() => {
    const sim = simRef.current
    if (!sim) return
    const { left, right, thrust } = keysHeld.current
    sim.ship.rotateDir = left && !right ? -1 : right && !left ? 1 : 0
    sim.ship.thrusting = thrust
  }, [])

  // Start / restart simulation when mode or runKey changes
  useEffect(() => {
    if (!mode) {
      simRef.current = null
      return
    }
    recordedRef.current = false
    setEndStats(null)
    setPaused(false)
    setInputValue('')
    simRef.current = new FactoroidsSimulation({
      mode,
      onAudio: (cue, combo) => audioRef.current?.play(cue, combo),
    })
  }, [mode, runKey])

  const handleFire = useCallback(() => {
    const sim = simRef.current
    if (!sim || sim.status !== 'playing') return
    void audioRef.current?.unlock()
    if (!inputValue.trim()) return
    const result = sim.fireNumber(inputValue)
    setInputValue('')
    if (result.bounced) {
      setInputShake(true)
      setTimeout(() => setInputShake(false), 260)
    }
  }, [inputValue])

  const resumeGame = useCallback(() => {
    const sim = simRef.current
    if (!sim || sim.status === 'gameover') return
    sim.setPaused(false)
    setPaused(false)
  }, [])

  const togglePause = useCallback(() => {
    const sim = simRef.current
    if (!sim || sim.status === 'gameover') return
    const next = sim.status !== 'paused'
    sim.setPaused(next)
    setPaused(next)
  }, [])

  // Keyboard listener for ship + number firing
  useEffect(() => {
    if (!mode) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault()
        keysHeld.current.left = true
        syncShipControls()
        return
      }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault()
        keysHeld.current.right = true
        syncShipControls()
        return
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault()
        keysHeld.current.thrust = true
        syncShipControls()
        return
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault()
        void audioRef.current?.unlock()
        setInputValue((prev) => (prev.length >= 4 ? prev : `${prev}${e.key}`))
        return
      }
      if (e.key === 'Backspace') {
        e.preventDefault()
        setInputValue((prev) => prev.slice(0, -1))
        return
      }
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault()
        handleFire()
        return
      }
      if (e.key === 'Escape') {
        e.preventDefault()
        togglePause()
      }
    }

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysHeld.current.left = false
        syncShipControls()
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysHeld.current.right = false
        syncShipControls()
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        keysHeld.current.thrust = false
        syncShipControls()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [handleFire, mode, syncShipControls, togglePause])

  // Canvas animation loop
  useEffect(() => {
    if (!mode) return
    let rafId = 0
    let lastTime = performance.now()
    let hudTimer = 0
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
          const targetW = Math.round(FACTOR_WIDTH * dpr)
          const targetH = Math.round(FACTOR_HEIGHT * dpr)
          if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW
            canvas.height = targetH
          }
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.save()
            ctx.scale(dpr, dpr)
            renderFactoroidsSimulation(ctx, sim, reduceMotionQuery?.matches ?? false)
            ctx.restore()
          }
        }

        hudTimer += dt
        if (hudTimer >= 0.08 || sim.status === 'gameover') {
          hudTimer = 0
          setHud({
            score: sim.score,
            wave: sim.wave,
            lives: sim.ship.lives,
            asteroids: sim.asteroids.length,
          })
        }

        if (sim.status === 'gameover' && !recordedRef.current) {
          recordedRef.current = true
          const stats = sim.getStats()
          setEndStats(stats)
          recordFactoroidsScore(mode, stats.score)
        }
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [mode, recordFactoroidsScore, runKey])

  if (!mode) {
    return (
      <div className="notebook-paper safe-area-shell min-h-dvh">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-2 py-4 sm:px-6 sm:py-6">
          <header className="neo-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="flex items-center gap-3">
              <button type="button" onClick={onBack} className="neo-btn px-3 text-sm">
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>{t(locale, 'back')}</span>
              </button>
              <div>
                <h1 className="text-xl font-bold sm:text-2xl">{t(locale, 'factoroidsTitle')}</h1>
                <p className="text-xs font-medium text-[var(--muted)] sm:text-sm">
                  {t(locale, 'factoroidsSubtitle')}
                </p>
              </div>
            </div>
          </header>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <article className="neo-card flex flex-col justify-between gap-4 bg-[#dcfce7] p-5">
              <div>
                <span className="inline-block rounded-md border-2 border-[var(--ink)] bg-[#16a34a] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                  12 → 3 × 4
                </span>
                <h2 className="mt-3 text-xl font-bold">{t(locale, 'factoroidsFactorsTitle')}</h2>
                <p className="mt-1 text-sm font-medium text-[var(--muted)]">
                  {t(locale, 'factoroidsFactorsDesc')}
                </p>
              </div>
              <div className="flex items-center justify-between border-t-2 border-[var(--ink)]/15 pt-3">
                <span className="font-mono text-xs font-bold">
                  {t(locale, 'bestScoreLabel')}: {profile.factoroidsBest.factors}
                </span>
                <button
                  type="button"
                  onClick={() => setMode('factors')}
                  className="neo-btn bg-white px-4 text-sm"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{t(locale, 'play')}</span>
                </button>
              </div>
            </article>

            <article className="neo-card flex flex-col justify-between gap-4 bg-[#dbeafe] p-5">
              <div>
                <span className="inline-block rounded-md border-2 border-[var(--ink)] bg-[#2563eb] px-2.5 py-0.5 font-mono text-xs font-extrabold text-white">
                  6/12 → ÷6 → 1/2
                </span>
                <h2 className="mt-3 text-xl font-bold">{t(locale, 'factoroidsFractionsTitle')}</h2>
                <p className="mt-1 text-sm font-medium text-[var(--muted)]">
                  {t(locale, 'factoroidsFractionsDesc')}
                </p>
              </div>
              <div className="flex items-center justify-between border-t-2 border-[var(--ink)]/15 pt-3">
                <span className="font-mono text-xs font-bold">
                  {t(locale, 'bestScoreLabel')}: {profile.factoroidsBest.fractions}
                </span>
                <button
                  type="button"
                  onClick={() => setMode('fractions')}
                  className="neo-btn bg-white px-4 text-sm"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{t(locale, 'play')}</span>
                </button>
              </div>
            </article>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="notebook-paper safe-area-shell flex min-h-dvh flex-col gap-1.5 px-1.5 py-1.5 sm:gap-2.5 sm:px-4 sm:py-2.5">
      {/* Slim single-row HUD on mobile, full HUD on PC */}
      <header className="neo-card flex flex-nowrap items-center justify-between gap-1.5 px-2 py-1 sm:gap-2 sm:px-3 sm:py-2">
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setMode(null)}
            aria-label={t(locale, 'quit')}
            className="neo-btn px-2 py-1 text-xs sm:px-2.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{t(locale, 'back')}</span>
          </button>
          <span className="hidden truncate font-display text-sm font-bold md:inline sm:text-base">
            {mode === 'factors'
              ? t(locale, 'factoroidsFactorsTitle')
              : t(locale, 'factoroidsFractionsTitle')}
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
          <span className="neo-card-sm flex shrink-0 items-center gap-1 bg-[#fee2e2] px-1.5 py-0.5 sm:px-2.5 sm:py-1">
            <Heart className="h-3 w-3 fill-[#dc2626] text-[var(--ink)] sm:h-3.5 sm:w-3.5" aria-hidden="true" />
            <span>{hud.lives}</span>
          </span>
          <span className="neo-card-sm shrink-0 bg-white px-1.5 py-0.5 sm:px-2.5 sm:py-1">
            <span className="hidden sm:inline">{t(locale, 'asteroidsLabel')}: </span>
            {hud.asteroids}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <button
            type="button"
            onClick={() => setDesktopNumpadOpen((v) => !v)}
            aria-label={t(locale, 'toggleNumpad')}
            className="neo-btn hidden px-2.5 py-1 text-xs lg:inline-flex"
          >
            <Keyboard className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, desktopNumpadOpen ? 'hideNumpad' : 'showNumpad')}</span>
          </button>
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
          </button>
        </div>
      </header>

      <p className="hidden text-center font-mono text-xs font-semibold text-[var(--muted)] lg:block">
        {t(locale, 'factoroidsControlsHint')}
      </p>

      {/* Canvas + Touch Pilot & Numpad */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 lg:flex-row lg:items-center lg:justify-center lg:gap-4">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
          <div className="neo-card flex w-full max-w-[1280px] items-center justify-center overflow-hidden bg-[#faf7f0] p-0.5 sm:p-1.5">
            <canvas
              ref={canvasRef}
              className="block aspect-[16/10] max-h-[calc(100dvh-7.25rem)] w-full max-w-full rounded-lg object-contain"
            />
          </div>

          <div
            className={`neo-card mx-auto hidden w-full max-w-md items-center justify-between gap-2 bg-white px-4 py-1.5 ${
              desktopNumpadOpen ? 'lg:hidden' : 'lg:flex'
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

        <aside
          className={`neo-card flex w-full shrink-0 flex-col gap-2.5 bg-white p-2.5 sm:p-3 lg:w-72 ${
            desktopNumpadOpen ? '' : 'lg:hidden'
          }`}
        >
          {/* Touch Flight Controls */}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              aria-label={t(locale, 'turnLeftBtn')}
              onPointerDown={() => {
                keysHeld.current.left = true
                syncShipControls()
              }}
              onPointerUp={() => {
                keysHeld.current.left = false
                syncShipControls()
              }}
              onPointerLeave={() => {
                keysHeld.current.left = false
                syncShipControls()
              }}
              onPointerCancel={() => {
                keysHeld.current.left = false
                syncShipControls()
              }}
              className="neo-btn bg-[#dbeafe] py-2"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t(locale, 'thrustBtn')}
              onPointerDown={() => {
                keysHeld.current.thrust = true
                syncShipControls()
              }}
              onPointerUp={() => {
                keysHeld.current.thrust = false
                syncShipControls()
              }}
              onPointerLeave={() => {
                keysHeld.current.thrust = false
                syncShipControls()
              }}
              onPointerCancel={() => {
                keysHeld.current.thrust = false
                syncShipControls()
              }}
              className="neo-btn bg-[#ffedd5] py-2"
            >
              <ArrowUp className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={t(locale, 'turnRightBtn')}
              onPointerDown={() => {
                keysHeld.current.right = true
                syncShipControls()
              }}
              onPointerUp={() => {
                keysHeld.current.right = false
                syncShipControls()
              }}
              onPointerLeave={() => {
                keysHeld.current.right = false
                syncShipControls()
              }}
              onPointerCancel={() => {
                keysHeld.current.right = false
                syncShipControls()
              }}
              className="neo-btn bg-[#dbeafe] py-2"
            >
              <ArrowRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <Numpad
            value={inputValue}
            locale={locale}
            allowNegative={false}
            compact
            shake={inputShake}
            onKeyTap={() => {
              void audioRef.current?.unlock()
              audioRef.current?.play('click')
            }}
            onDigit={(d) => {
              void audioRef.current?.unlock()
              setInputValue((prev) => (prev.length >= 4 ? prev : `${prev}${d}`))
            }}
            onToggleNegative={() => undefined}
            onBackspace={() => setInputValue((prev) => prev.slice(0, -1))}
            onClear={() => setInputValue('')}
            onSubmit={handleFire}
          />
        </aside>
      </div>

      {/* Pause Modal */}
      <ModalDialog
        open={paused && endStats === null}
        onClose={resumeGame}
        title={t(locale, 'gamePaused')}
        closeLabel={t(locale, 'resume')}
      >
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => setMode(null)} className="neo-btn bg-[#fee2e2] px-4 text-sm">
            {t(locale, 'quit')}
          </button>
          <button
            type="button"
            onClick={() => setRunKey((k) => k + 1)}
            className="neo-btn px-4 text-sm"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, 'replay')}</span>
          </button>
          <button type="button" onClick={resumeGame} className="neo-btn bg-[#4ade80] px-4 text-sm">
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>{t(locale, 'resume')}</span>
          </button>
        </div>
      </ModalDialog>

      {/* Game Over Modal */}
      <ModalDialog
        open={endStats !== null}
        onClose={() => setMode(null)}
        lightDismiss={false}
        title={t(locale, 'factoroidsTitle')}
        closeLabel={t(locale, 'close')}
      >
        {endStats && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="neo-card-sm bg-[#fef9c3] p-3">
                <div className="eyebrow">{t(locale, 'scoreLabel')}</div>
                <div className="font-mono text-xl font-extrabold">{endStats.score}</div>
              </div>
              <div className="neo-card-sm bg-[#dbeafe] p-3">
                <div className="eyebrow">{t(locale, 'waveLabel', { wave: endStats.wave })}</div>
                <div className="font-mono text-xl font-extrabold">
                  {endStats.asteroidsDestroyed} <Crosshair className="inline h-4 w-4" aria-hidden="true" />
                </div>
              </div>
              <div className="neo-card-sm bg-[#dcfce7] p-3">
                <div className="eyebrow">{t(locale, 'accuracyLabel')}</div>
                <div className="font-mono text-lg font-extrabold">{endStats.accuracy}%</div>
              </div>
              <div className="neo-card-sm bg-[#ffedd5] p-3">
                <div className="eyebrow">{t(locale, 'bestComboStat')}</div>
                <div className="font-mono text-lg font-extrabold">×{endStats.bestCombo}</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => setMode(null)} className="neo-btn px-4 text-sm">
                {t(locale, 'back')}
              </button>
              <button
                type="button"
                onClick={() => setRunKey((k) => k + 1)}
                className="neo-btn bg-[#4ade80] px-4 text-sm"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>{t(locale, 'replay')}</span>
              </button>
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  )
}
