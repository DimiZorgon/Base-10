import type { KeyboardEvent } from 'react'
import type { GameState, TargetMode } from '../engine/simulation'
import type { Grade, Language, Point, TowerFamilyId, UpgradePathId } from '../data'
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
  selectedTowerFamily: TowerFamilyId | null
  selectedTowerId: number | null
  placementPosition: Point | null
  placementValid: boolean | null
  onAnswerChange: (value: string) => void
  onSubmitAnswer: () => void
  onBoardClick: (point: Point) => void
  onBoardHover: (point: Point) => void
  onSelectTowerFamily: (family: TowerFamilyId | null) => void
  onSetTowerTargeting: (id: number, mode: TargetMode) => void
  onUpgradeTower: (id: number, path: UpgradePathId) => void
  onSellTower: (id: number) => void
  onSetPaused: (paused: boolean) => void
  onSetSpeed: (speed: 1 | 2) => void
  onCastBlizzard: () => void
  onCastSimplify: () => void
  onStartWave: () => void
  onBack: () => void
  onReplay: () => void
  onNextLevel: () => void
  onOpenUpgradeTree: () => void
  onSandboxSpawn?: (settings: { archetype: 'normal' | 'fast' | 'tank' | 'splitter' | 'boss'; minTerms: number; maxTerms: number }) => void
}

export function GameScreen(props: GameScreenProps) {
  const {
    state, mode, grade, language, answer, selectedTowerFamily, selectedTowerId,
    placementPosition, placementValid, onAnswerChange, onSubmitAnswer, onBoardClick,
    onBoardHover, onSelectTowerFamily, onSetTowerTargeting, onUpgradeTower, onSellTower, onSetPaused,
    onSetSpeed, onCastBlizzard, onCastSimplify, onStartWave, onBack, onReplay,
    onNextLevel, onOpenUpgradeTree, onSandboxSpawn,
  } = props
  const t = (key: Parameters<typeof translate>[1]) => translate(language, key)
  const selectedTower = state.towers.find((tower) => tower.id === selectedTowerId) ?? null
  const finished = state.phase === 'won' || state.phase === 'lost'
  const controlsDisabled = finished || state.paused || state.phase === 'paused'
  const waveActive = state.enemies.length > 0 || state.scheduledSpawns.length > 0
  const modeLabel = mode === 'tutorial' ? t('menuTutorial')
    : mode === 'campaign' ? t('campaign')
      : mode === 'arcade' ? t('arcade')
        : t('sandbox')
  const visibleExpressions = state.enemies.slice(0, 5).map((enemy) => formatAst(enemy.ast))
  const ariaLabel = [
    `${modeLabel}. ${t('wave')} ${state.wave}. ${state.enemies.length} ${t('enemyNormal')}.`,
    t('boardKeyboardHelp'),
    ...visibleExpressions,
    state.enemies.length > visibleExpressions.length
      ? `${state.enemies.length - visibleExpressions.length} ${t('enemyNormal')}`
      : '',
  ].filter(Boolean).join(' ')
  const canSubmit = !finished && answer !== '' && answer !== '-' && !answer.endsWith('/')

  const handleAnswerKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      if (canSubmit) onSubmitAnswer()
    }
  }

  return (
    <main className="mx-auto min-h-screen w-[min(1120px,calc(100%-24px))] py-3 sm:w-[min(1120px,calc(100%-32px))] sm:py-5">
      <header className="flex items-center justify-between gap-3 border-b-2 border-[#252523] pb-3">
        <button type="button" onClick={onBack} className="min-h-11 border-2 border-[#252523] bg-[#fffdf8] px-3 font-bold shadow-[2px_2px_0_#252523]">
          ← {t('back')}
        </button>
        <div className="text-center">
          <p className="mb-0 font-mono text-[10px] font-bold tracking-[0.12em] text-[#6f6a60]">{t('appTitle')}</p>
          <h1 className="m-0 text-lg font-black sm:text-2xl">{modeLabel}</h1>
        </div>
        <button type="button" onClick={onOpenUpgradeTree} className="min-h-11 border-2 border-[#252523] bg-[#f6f0df] px-3 text-sm font-bold shadow-[2px_2px_0_#252523]">
          {t('upgrade')}
        </button>
      </header>

      {mode === 'tutorial' && (
        <aside aria-label={t('tutorialPrompt')} className="mt-3 border-2 border-[#252523] bg-[#f5c84c] px-3 py-2 text-sm font-bold shadow-[2px_2px_0_#252523]">
          {t('tutorialPrompt')}
        </aside>
      )}

      <section aria-label={t('health')} className="mt-3 grid grid-cols-3 gap-2 border-2 border-[#252523] bg-[#fffdf8] p-2 shadow-[3px_3px_0_#252523] sm:grid-cols-6">
        <div><span className="block text-[10px] text-[#6f6a60]">{t('lives')}</span><strong className="text-lg">{Number.isFinite(state.lives) ? state.lives : '∞'}</strong></div>
        <div><span className="block text-[10px] text-[#6f6a60]">{t('currency')}</span><strong className="text-lg">{Number.isFinite(state.coins) ? state.coins : '∞'}</strong></div>
        <div><span className="block text-[10px] text-[#6f6a60]">{t('wave')}</span><strong className="text-lg">{state.wave}/{Number.isFinite(state.maxWaves) ? state.maxWaves : '∞'}</strong></div>
        <div><span className="block text-[10px] text-[#6f6a60]">{t('combo')}</span><strong className="text-lg">×{state.stats.combo}</strong></div>
        <div><span className="block text-[10px] text-[#6f6a60]">{t('score')}</span><strong className="text-lg">{state.stats.totalResolved}</strong></div>
        <div>
          <span className="block text-[10px] text-[#6f6a60]">{t('speed')}</span>
          <button type="button" disabled={finished} onClick={() => onSetSpeed(state.speed === 1 ? 2 : 1)} className="font-mono text-lg font-black disabled:opacity-45">
            ×{state.speed}
          </button>
        </div>
      </section>

      <div className="mt-3 grid gap-3 lg:grid-cols-[minmax(0,1fr)_280px]">
        <section aria-label={modeLabel} className="min-w-0">
          <div className="overflow-hidden border-2 border-[#252523] bg-[#fffdf8] shadow-[4px_4px_0_#252523]">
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
            <p role="status" className={`mt-2 text-sm font-bold ${placementValid ? 'text-[#497a3e]' : 'text-[#b84b47]'}`}>
              {placementValid ? t('placeTower') : t('invalidPlacement')}
            </p>
          )}
        </section>

        <aside className="grid content-start gap-3">
          <section aria-label={t('enterAnswer')} className="border-2 border-[#252523] bg-[#fffdf8] p-3 shadow-[3px_3px_0_#252523]">
            <label htmlFor="game-answer" className="mb-2 block font-mono text-[11px] font-black">{t('enterAnswer')}</label>
            <div className="hidden gap-2 sm:flex">
              <input
                id="game-answer"
                value={answer}
                disabled={controlsDisabled}
                onChange={(event) => onAnswerChange(event.target.value)}
                onKeyDown={handleAnswerKeyDown}
                aria-label={t('enterAnswer')}
                className="min-h-12 min-w-0 flex-1 border-2 border-[#252523] bg-[#fffdf8] px-3 font-mono text-xl font-bold"
              />
              <button type="button" aria-label={t('submitAnswer')} disabled={!canSubmit || controlsDisabled} onClick={onSubmitAnswer} className="min-h-12 border-2 border-[#252523] bg-[#70b85d] px-4 font-black shadow-[2px_2px_0_#252523] disabled:opacity-45">
                ✓
              </button>
            </div>
            <div className="sm:hidden">
              <Numpad
                grade={grade}
                language={language}
                value={answer}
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
            onSellTower={onSellTower}
          />
          {mode === 'sandbox' && onSandboxSpawn && (
            <SandboxPanel language={language} disabled={controlsDisabled} onSandboxSpawn={onSandboxSpawn} />
          )}
        </aside>
      </div>

      <section aria-label={t('pause')} className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        <button type="button" disabled={finished} onClick={() => onSetPaused(!state.paused)} className="min-h-12 border-2 border-[#252523] bg-[#fffdf8] px-4 font-bold shadow-[2px_2px_0_#252523] disabled:opacity-45">
          {state.paused ? `▶ ${t('resume')}` : `Ⅱ ${t('pause')}`}
        </button>
        <button type="button" disabled={controlsDisabled || state.blizzardCooldownRemainingMs > 0} onClick={onCastBlizzard} className="min-h-12 border-2 border-[#252523] bg-[#79bfe1] px-4 font-bold shadow-[2px_2px_0_#252523] disabled:opacity-45">
          ❄ {t('blizzard')}
        </button>
        <button type="button" disabled={controlsDisabled || state.simplifyCooldownRemainingMs > 0} onClick={onCastSimplify} className="min-h-12 border-2 border-[#252523] bg-[#f5c84c] px-4 font-bold shadow-[2px_2px_0_#252523] disabled:opacity-45">
          ✦ {t('simplify')}
        </button>
        <button type="button" disabled={controlsDisabled || waveActive} onClick={onStartWave} className="col-span-2 min-h-12 border-2 border-[#252523] bg-[#70b85d] px-5 font-black shadow-[3px_3px_0_#252523] disabled:opacity-45 sm:ml-auto sm:col-span-1">
          {state.wave === 0 ? t('start') : t('next')}
        </button>
      </section>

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
  )
}

export default GameScreen
