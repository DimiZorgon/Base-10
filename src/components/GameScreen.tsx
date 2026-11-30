import type { KeyboardEvent } from 'react'
import {
  ArrowLeft,
  FastForward,
  Flame,
  GitBranch,
  Heart,
  Pause,
  Pencil,
  Play,
  RefreshCw,
  Snowflake,
  Sparkles,
  Trophy,
  Waves,
} from 'lucide-react'
import type { GameState, TargetMode } from '../engine/simulation'
import type { Grade, Language, MapId, Point, TowerFamilyId } from '../data'
import { formatAst } from '../engine/ast'
import { translate } from '../data/i18n'
import { GameCanvas } from './GameCanvas'
import Numpad from './Numpad'
import TowerDock from './TowerDock'
import TowerInspector from './TowerInspector'
import SandboxPanel from './SandboxPanel'
import EndGameModal from './EndGameModal'

export interface GameScreenProps {
  state: GameState
  mode: 'tutorial' | 'campaign' | 'arcade' | 'sandbox'
  grade: Grade
  language: Language
  answer: string
  answerFeedback?: 'correct' | 'error' | null
  selectedTowerFamily: TowerFamilyId | null
  selectedTowerId: number | null
  placementPosition: Point | null
  placementValid: boolean | null
  onAnswerChange: (value: string) => void
  onSubmitAnswer: () => void
  onBoardClick: (point: Point) => void
  onBoardHover: (point: Point) => void
  onSelectTowerFamily: (family: TowerFamilyId | null) => void
  onCloseTowerInspector: () => void
  onSetTowerTargeting: (id: number, mode: TargetMode) => void
  onUpgradeTower: (id: number) => void
  onEvolveTower: (id: number) => void
  onSellTower: (id: number) => void
  onSetPaused: (paused: boolean) => void
  onSetSpeed: (speed: 1 | 2) => void
  onToggleAutoStart: () => void
  autoStart: boolean
  onCastBlizzard: () => void
  onCastSimplify: () => void
  onStartWave: () => void
  onBack: () => void
  onReplay: () => void
  onNextLevel: () => void
  onOpenUpgradeTree: () => void
  onSandboxSpawn?: (settings: { archetype: 'normal' | 'fast' | 'tank' | 'splitter' | 'boss'; minTerms: number; maxTerms: number }) => void
  onChangeSandboxMap?: (mapId: MapId) => void
}

export function GameScreen(props: GameScreenProps) {
  const {
    state,
    mode,
    grade,
    language,
    answer,
    answerFeedback = null,
    selectedTowerFamily,
    selectedTowerId,
    placementPosition,
    placementValid,
    onAnswerChange,
    onSubmitAnswer,
    onBoardClick,
    onBoardHover,
    onSelectTowerFamily,
    onCloseTowerInspector,
    onSetTowerTargeting,
    onUpgradeTower,
    onEvolveTower,
    onSellTower,
    onSetPaused,
    onSetSpeed,
    onToggleAutoStart,
    autoStart,
    onCastBlizzard,
    onCastSimplify,
    onStartWave,
    onBack,
    onReplay,
    onNextLevel,
    onOpenUpgradeTree,
    onSandboxSpawn,
    onChangeSandboxMap,
  } = props

  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const selectedTower = state.towers.find((tower) => tower.id === selectedTowerId) ?? null
  const finished = state.phase === 'won' || state.phase === 'lost'
  const controlsDisabled = finished || state.paused || state.phase === 'paused'
  const waveActive = state.enemies.length > 0 || state.scheduledSpawns.length > 0
  const modeLabel = mode === 'tutorial' ? t('menuTutorial')
    : mode === 'campaign' ? state.map.name
      : mode === 'arcade' ? t('arcade')
        : t('sandbox')
  const visibleExpressions = state.enemies.slice(0, 5).map((enemy) => formatAst(enemy.ast))
  const ariaLabel = [
    `${modeLabel}. ${t('wave')} ${state.wave}. ${state.enemies.length} ${t('enemyNormal')}.`,
    t('boardKeyboardHelp'),
    ...visibleExpressions,
  ].filter(Boolean).join(' ')
  const canSubmit = !finished && answer !== '' && answer !== '-' && !answer.endsWith('/')

  const handleAnswerKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (canSubmit) onSubmitAnswer()
    }
  }

  return (
    <div className="notebook-paper safe-area-shell min-h-screen">
      <main className="mx-auto w-[min(1260px,calc(100%-16px))] py-2.5 sm:w-[min(1260px,calc(100%-32px))] sm:py-4">
        <header className="flex items-center justify-between gap-2 pb-2.5">
          <button type="button" onClick={onBack} className="neo-btn px-3 py-1.5 text-sm">
            <ArrowLeft className="h-4 w-4" />
            <span className="hidden sm:inline">{t('back')}</span>
          </button>
          <div className="min-w-0 text-center">
            <p className="eyebrow mb-0">{t('appTitle')}</p>
            <h1 className="m-0 truncate text-lg font-black sm:text-2xl">{modeLabel}</h1>
          </div>
          <button
            type="button"
            onClick={onOpenUpgradeTree}
            className="neo-btn bg-[#fef08a] px-3 py-1.5 text-sm"
          >
            <GitBranch className="h-4 w-4" />
            <span className="hidden sm:inline">{t('menuUpgrades')}</span>
          </button>
        </header>

        {mode === 'tutorial' && (
          <aside aria-label={t('tutorialPrompt')} className="neo-card-sm mb-2.5 bg-[#fef08a] px-3 py-2 text-xs font-bold sm:text-sm">
            {t('tutorialPrompt')}
          </aside>
        )}

        {/* Top HUD */}
        <section aria-label={t('health')} className="neo-card mb-2.5 grid grid-cols-3 gap-2 p-2 sm:grid-cols-6 sm:px-3">
          <div className="flex items-center gap-2 rounded-lg bg-[#ffe4e6] px-2.5 py-1.5">
            <Heart className="h-4 w-4 shrink-0 text-[#e11d48]" />
            <div>
              <span className="block text-[10px] font-bold text-[#52525b]">{t('lives')}</span>
              <strong className="font-mono text-base font-black">{Number.isFinite(state.lives) ? state.lives : '∞'}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-[#fef9c3] px-2.5 py-1.5">
            <Pencil className="h-4 w-4 shrink-0 text-[#ca8a04]" />
            <div>
              <span className="block text-[10px] font-bold text-[#52525b]">{t('currency')}</span>
              <strong className="font-mono text-base font-black">{Number.isFinite(state.coins) ? state.coins : '∞'}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-[#dbeafe] px-2.5 py-1.5">
            <Waves className="h-4 w-4 shrink-0 text-[#2563eb]" />
            <div>
              <span className="block text-[10px] font-bold text-[#52525b]">{t('wave')}</span>
              <strong className="font-mono text-base font-black">{state.wave}/{Number.isFinite(state.maxWaves) ? state.maxWaves : '∞'}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-[#ffedd5] px-2.5 py-1.5">
            <Flame className="h-4 w-4 shrink-0 text-[#ea580c]" />
            <div>
              <span className="block text-[10px] font-bold text-[#52525b]">{t('combo')}</span>
              <strong className="font-mono text-base font-black">×{state.stats.combo}</strong>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-[#dcfce7] px-2.5 py-1.5">
            <Trophy className="h-4 w-4 shrink-0 text-[#16a34a]" />
            <div>
              <span className="block text-[10px] font-bold text-[#52525b]">{t('score')}</span>
              <strong className="font-mono text-base font-black">{state.stats.totalResolved}</strong>
            </div>
          </div>
          <button
            type="button"
            aria-pressed={autoStart}
            onClick={onToggleAutoStart}
            className="neo-btn min-h-0 justify-center px-2 py-1 text-xs font-extrabold"
            style={{ backgroundColor: autoStart ? '#bbf7d0' : '#f3ede0' }}
          >
            <RefreshCw className={`h-3.5 w-3.5 ${autoStart ? 'text-[#16a34a]' : 'text-[#52525b]'}`} />
            <span>{autoStart ? t('autoStartOn') : t('autoStartOff')}</span>
          </button>
        </section>

        <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_325px]">
          {/* Left column: Canvas + Wave & Spell bar */}
          <section aria-label={modeLabel} className="min-w-0">
            <div className="neo-card overflow-hidden p-0">
              <GameCanvas
                state={state}
                placementFamily={selectedTowerFamily}
                placementPosition={placementPosition}
                placementValid={placementValid}
                selectedTowerId={selectedTowerId}
                ariaLabel={ariaLabel}
                onBoardClick={onBoardClick}
                onBoardHover={onBoardHover}
              />
            </div>

            {placementPosition && (
              <p
                role="status"
                className={`mt-2 rounded-lg border-2 border-[#18181b] px-3 py-1.5 text-xs font-extrabold sm:text-sm ${
                  placementValid ? 'bg-[#dcfce7] text-[#14532d]' : 'bg-[#fee2e2] text-[#991b1b]'
                }`}
              >
                {placementValid ? t('placeTower') : t('invalidPlacement')}
              </p>
            )}

            {/* Action & Spells Bar */}
            <section aria-label={t('pause')} className="mt-2.5 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                disabled={finished}
                onClick={() => onSetPaused(!state.paused)}
                className="neo-btn px-3 py-2 text-sm"
              >
                {state.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                {state.paused ? t('resume') : t('pause')}
              </button>
              <button
                type="button"
                disabled={controlsDisabled || state.blizzardCooldownRemainingMs > 0}
                onClick={onCastBlizzard}
                className="neo-btn bg-[#bae6fd] px-3 py-2 text-sm"
              >
                <Snowflake className="h-4 w-4" />
                {t('blizzard')}
                {state.blizzardCooldownRemainingMs > 0 && (
                  <span className="font-mono text-xs">({Math.ceil(state.blizzardCooldownRemainingMs / 1000)}s)</span>
                )}
              </button>
              <button
                type="button"
                disabled={controlsDisabled || state.simplifyCooldownRemainingMs > 0}
                onClick={onCastSimplify}
                className="neo-btn bg-[#fef08a] px-3 py-2 text-sm"
              >
                <Sparkles className="h-4 w-4" />
                {t('simplify')}
                {state.simplifyCooldownRemainingMs > 0 && (
                  <span className="font-mono text-xs">({Math.ceil(state.simplifyCooldownRemainingMs / 1000)}s)</span>
                )}
              </button>
              {/* Unified BTD6-style Play / Fast-Forward (x1 / x2) button */}
              <button
                type="button"
                disabled={controlsDisabled}
                onClick={() => {
                  if (!waveActive) {
                    onStartWave()
                  } else {
                    onSetSpeed(state.speed === 1 ? 2 : 1)
                  }
                }}
                aria-label={
                  !waveActive
                    ? (state.wave === 0 ? t('start') : t('next'))
                    : (state.speed === 1 ? t('normalSpeed') : t('doubleSpeed'))
                }
                className="neo-btn col-span-2 px-5 py-2 text-sm font-black sm:ml-auto sm:col-span-1"
                style={{
                  backgroundColor: !waveActive
                    ? '#4ade80'
                    : state.speed === 2
                      ? '#facc15'
                      : '#bbf7d0',
                }}
              >
                {!waveActive ? (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>{state.wave === 0 ? t('start') : `${t('next')} (${state.wave + 1})`}</span>
                  </>
                ) : (
                  <>
                    {state.speed === 2 ? (
                      <FastForward className="h-4 w-4 fill-current" />
                    ) : (
                      <Play className="h-4 w-4 fill-current" />
                    )}
                    <span className="font-mono">×{state.speed}</span>
                  </>
                )}
              </button>
            </section>
          </section>

          {/* Right column (desktop) / Bottom stack (mobile) */}
          <aside className="grid content-start gap-2.5">
            <section
              aria-label={t('enterAnswer')}
              className={`neo-card p-3 ${answerFeedback === 'error' ? 'animate-comic-shake' : ''}`}
              style={{
                backgroundColor: answerFeedback === 'error'
                  ? '#fff1f2'
                  : answerFeedback === 'correct'
                    ? '#f0fdf4'
                    : '#fffdf8',
              }}
            >
              <label
                htmlFor="game-answer"
                className="mb-1.5 flex items-center justify-between font-mono text-[11px] font-extrabold uppercase text-[#52525b]"
              >
                <span>{t('enterAnswer')}</span>
                <span className="hidden text-[10px] font-semibold lg:inline">{t('keyboardHint')}</span>
              </label>
              <div className="hidden gap-2 sm:flex">
                <input
                  id="game-answer"
                  value={answer}
                  disabled={controlsDisabled}
                  onChange={(event) => onAnswerChange(event.target.value)}
                  onKeyDown={handleAnswerKeyDown}
                  aria-label={t('enterAnswer')}
                  placeholder="0"
                  className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-[#18181b] bg-white px-3 font-mono text-xl font-extrabold"
                />
                <button
                  type="button"
                  aria-label={t('submitAnswer')}
                  disabled={!canSubmit || controlsDisabled}
                  onClick={onSubmitAnswer}
                  className="neo-btn min-h-12 bg-[#4ade80] px-4 text-lg font-black"
                >
                  ✓
                </button>
              </div>
              <div className="sm:hidden">
                <Numpad
                  grade={grade}
                  language={language}
                  value={answer}
                  feedback={answerFeedback}
                  onChange={onAnswerChange}
                  onSubmit={onSubmitAnswer}
                  disabled={controlsDisabled}
                />
              </div>
            </section>

            <TowerDock
              coins={state.coins}
              grade={grade}
              language={language}
              selectedFamily={selectedTowerFamily}
              disabled={controlsDisabled}
              onSelectTowerFamily={onSelectTowerFamily}
            />

            <TowerInspector
              tower={selectedTower}
              language={language}
              disabled={controlsDisabled}
              coins={state.coins}
              sandbox={state.sandbox}
              unlockedUpgrades={state.unlockedUpgrades}
              onSetTowerTargeting={onSetTowerTargeting}
              onUpgradeTower={onUpgradeTower}
              onEvolveTower={onEvolveTower}
              onSellTower={onSellTower}
              onClose={onCloseTowerInspector}
            />

            {mode === 'sandbox' && onSandboxSpawn && (
              <SandboxPanel
                language={language}
                currentMapId={state.map.id}
                disabled={controlsDisabled}
                onSandboxSpawn={onSandboxSpawn}
                onChangeMap={onChangeSandboxMap}
              />
            )}
          </aside>
        </div>

        {state.finish && (
          <EndGameModal
            finish={state.finish}
            language={language}
            towerMvpFamily={state.towers.find((tower) => tower.id === state.finish?.towerMvpId)?.family ?? null}
            onReplay={onReplay}
            onNextLevel={onNextLevel}
            onBack={onBack}
          />
        )}
      </main>
    </div>
  )
}

export default GameScreen
