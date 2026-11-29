import { useEffect, useMemo, useRef, useState } from 'react'
import type { Grade, MapId, Point, TowerFamilyId } from './data'
import {
  CAMPAIGN_MAPS,
  createArcadeWave,
  getCampaignWaves,
  TUTORIAL_WAVES,
} from './data'
import type { GameState, TargetMode } from './engine/simulation'
import {
  castBlizzard,
  castSimplify,
  createSimulation,
  getTowerPlacementError,
  placeTower,
  scheduleWave,
  setPaused,
  setSpeed,
  sellTower,
  spawnEnemy,
  stepSimulation,
  submitAnswer,
  upgradeTower,
  setTowerTargeting,
} from './engine/simulation'
import { createAudioPlayer } from './engine/audio'
import type { AudioCue } from './engine/audio'
import CampaignMap from './components/CampaignMap'
import GameScreen from './components/GameScreen'
import MainMenu from './components/MainMenu'
import SettingsModal from './components/SettingsModal'
import TowerUpgradeTreeModal from './components/TowerUpgradeTreeModal'
import { useGameStore } from './store/useGameStore'
import type { Medal } from './store/useGameStore'

type Screen = 'menu' | 'campaign' | 'game'
type GameMode = 'tutorial' | 'campaign' | 'arcade' | 'sandbox'

export default function App() {
  const grade = useGameStore((state) => state.grade)
  const language = useGameStore((state) => state.language)
  const muted = useGameStore((state) => state.muted)
  const [screen, setScreen] = useState<Screen>('menu')
  const [mode, setMode] = useState<GameMode>('tutorial')
  const [mapId, setMapId] = useState<MapId>('tutorial')
  const [game, setGame] = useState<GameState | null>(null)
  const [answer, setAnswer] = useState('')
  const [selectedTowerFamily, setSelectedTowerFamily] = useState<TowerFamilyId | null>(null)
  const [selectedTowerId, setSelectedTowerId] = useState<number | null>(null)
  const [placementPosition, setPlacementPosition] = useState<Point | null>(null)
  const [placementValid, setPlacementValid] = useState<boolean | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [upgradeTreeOpen, setUpgradeTreeOpen] = useState(false)
  const gameRef = useRef<GameState | null>(null)
  const finishRecordedRef = useRef(false)
  const modeRef = useRef<GameMode>('tutorial')
  const resumeAfterUpgradeTreeRef = useRef(false)
  const audioPlayer = useMemo(() => createAudioPlayer(), [])
  const audioFailureReportedRef = useRef(false)

  const reportAudioFailure = (error: unknown) => {
    if (audioFailureReportedRef.current) return
    audioFailureReportedRef.current = true
    console.warn('Base-10 audio is unavailable.', error)
  }

  const playAudioCue = (cue: AudioCue) => {
    if (typeof AudioContext === 'undefined') return
    try {
      audioPlayer.play(cue)
    } catch (error) {
      reportAudioFailure(error)
    }
  }

  useEffect(() => {
    audioPlayer.setMuted(muted)
  }, [audioPlayer, muted])

  const commitGame = (next: GameState) => {
    const previous = gameRef.current
    gameRef.current = next
    setGame(next)

    if (previous) {
      if (next.finish && !previous.finish) {
        playAudioCue(next.finish.victory ? 'win' : 'lose')
      } else if (next.lives < previous.lives) {
        playAudioCue('leak')
      } else if (next.stats.manualKills > previous.stats.manualKills) {
        playAudioCue('=')
      } else if (next.stats.towerKills > previous.stats.towerKills) {
        playAudioCue('hit')
      }
    }

    if (!previous?.finish && next.finish && !finishRecordedRef.current) {
      finishRecordedRef.current = true
      const store = useGameStore.getState()
      for (const [family, xp] of Object.entries(next.finish.xpEarned) as [TowerFamilyId, number][]) {
        if (xp > 0) store.addTowerXp(family, xp)
      }
      if (next.finish.victory && (modeRef.current === 'tutorial' || modeRef.current === 'campaign')) {
        const medal: Medal = next.finish.accuracy >= 0.9
          ? 'gold'
          : next.finish.accuracy >= 0.7
            ? 'silver'
            : 'bronze'
        store.recordMapCompletion(next.map.id, next.grade, medal)
      }
      if (modeRef.current === 'arcade') {
        store.setArcadeBest({
          wave: next.finish.waveReached,
          score: next.finish.totalResolved,
        })
      }
    }
  }

  const startGame = (nextMode: GameMode, nextMapId: MapId, nextGrade: Grade = grade) => {
    if (typeof AudioContext !== 'undefined') {
      void audioPlayer.unlock().catch(reportAudioFailure)
    }
    modeRef.current = nextMode
    finishRecordedRef.current = false
    const sandbox = nextMode === 'sandbox'
    const maxWaves = nextMode === 'tutorial' ? TUTORIAL_WAVES.length
      : nextMode === 'campaign' ? 5
        : Number.POSITIVE_INFINITY
    const initial = createSimulation({
      mapId: nextMapId,
      grade: nextGrade,
      sandbox,
      unlockedUpgrades: useGameStore.getState().unlockedUpgrades,
      startingLives: sandbox ? Number.POSITIVE_INFINITY : 100,
      startingCoins: sandbox ? Number.POSITIVE_INFINITY : 250,
      maxWaves,
    })
    setMode(nextMode)
    setMapId(nextMapId)
    setAnswer('')
    setSelectedTowerFamily(null)
    setSelectedTowerId(null)
    setPlacementPosition(null)
    setPlacementValid(null)
    gameRef.current = initial
    setGame(initial)
    setScreen('game')
  }

  useEffect(() => {
    if (screen !== 'game') return
    let frameId = 0
    let previousTimestamp: number | null = null
    const tick = (timestamp: number) => {
      const current = gameRef.current
      if (current && !current.paused && current.phase !== 'won' && current.phase !== 'lost') {
        const deltaMs = previousTimestamp === null ? 0 : timestamp - previousTimestamp
        const next = stepSimulation(current, deltaMs)
        if (next !== current) commitGame(next)
      }
      previousTimestamp = timestamp
      frameId = window.requestAnimationFrame(tick)
    }
    frameId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frameId)
  }, [screen])

  useEffect(() => {
    if (screen !== 'game') return
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) return
      const current = gameRef.current
      if (!current || current.finish) return
      if (event.code === 'Space' && !(target instanceof HTMLButtonElement)) {
        event.preventDefault()
        commitGame(setPaused(current, !current.paused))
      } else if (['1', '2', '3'].includes(event.key)) {
        setSelectedTowerFamily((['add', 'sub', 'eq'] as const)[Number(event.key) - 1])
        setSelectedTowerId(null)
      } else if (event.key === 'Escape') {
        setSelectedTowerFamily(null)
        setPlacementPosition(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [screen])

  const startWave = () => {
    const current = gameRef.current
    if (!current) return
    const nextWave = current.wave + 1
    const definition = mode === 'tutorial'
      ? TUTORIAL_WAVES[nextWave - 1]
      : mode === 'campaign'
        ? getCampaignWaves(mapId as Exclude<MapId, 'tutorial'>, current.grade)[nextWave - 1]
        : createArcadeWave(nextWave, current.grade)
    if (!definition) throw new RangeError(`No wave ${nextWave} is defined for ${mode}.`)
    commitGame(scheduleWave(current, definition))
  }

  const handleBoardClick = (point: Point) => {
    const current = gameRef.current
    if (!current || current.paused || current.phase === 'paused' || current.finish) return
    if (selectedTowerFamily) {
      const next = placeTower(current, selectedTowerFamily, point)
      commitGame(next)
      if (next.towers.length > current.towers.length) {
        setSelectedTowerId(next.towers[next.towers.length - 1].id)
        setSelectedTowerFamily(null)
        setPlacementPosition(null)
        setPlacementValid(null)
      } else {
        setPlacementValid(false)
      }
      return
    }
    const tower = current.towers
      .map((entry) => ({ entry, distance: Math.hypot(entry.position.x - point.x, entry.position.y - point.y) }))
      .filter(({ distance }) => distance <= 34)
      .sort((a, b) => a.distance - b.distance)[0]?.entry
    setSelectedTowerId(tower?.id ?? null)
  }

  const handleBoardHover = (point: Point) => {
    const current = gameRef.current
    const canPlace = current && !current.paused && current.phase !== 'paused' && !current.finish
    setPlacementPosition(selectedTowerFamily && canPlace ? point : null)
    setPlacementValid(
      selectedTowerFamily && current && canPlace
        ? getTowerPlacementError(current, selectedTowerFamily, point) === null
        : null,
    )
  }

  const submit = () => {
    const current = gameRef.current
    if (!current || current.paused || current.phase === 'paused' || current.finish || !answer) return
    commitGame(submitAnswer(current, answer))
    setAnswer('')
  }

  const backToMenu = () => {
    setScreen('menu')
    setSelectedTowerFamily(null)
    setSelectedTowerId(null)
  }

  const nextLevel = () => {
    if (mode === 'tutorial') {
      setScreen('campaign')
      return
    }
    const currentIndex = CAMPAIGN_MAPS.findIndex((entry) => entry.id === mapId)
    const nextMap = CAMPAIGN_MAPS[currentIndex + 1]
    if (mode === 'campaign' && nextMap && useGameStore.getState().unlockedMaps.includes(nextMap.id)) {
      startGame('campaign', nextMap.id)
    } else {
      backToMenu()
    }
  }

  const openUpgradeTree = () => {
    const current = gameRef.current
    resumeAfterUpgradeTreeRef.current = Boolean(current && !current.paused && !current.finish)
    if (resumeAfterUpgradeTreeRef.current && current) commitGame(setPaused(current, true))
    setUpgradeTreeOpen(true)
  }

  const closeUpgradeTree = () => {
    setUpgradeTreeOpen(false)
    const current = gameRef.current
    if (current) {
      const syncedState = {
        ...current,
        unlockedUpgrades: useGameStore.getState().unlockedUpgrades,
      }
      commitGame(
        resumeAfterUpgradeTreeRef.current && current.phase === 'paused'
          ? setPaused(syncedState, false)
          : syncedState,
      )
    }
    resumeAfterUpgradeTreeRef.current = false
  }

  if (screen === 'campaign') {
    return (
      <>
        <CampaignMap
          grade={grade}
          onBack={() => setScreen('menu')}
          onSelectMap={(selectedMapId, selectedGrade) => startGame('campaign', selectedMapId, selectedGrade)}
        />
        {upgradeTreeOpen && <TowerUpgradeTreeModal isOpen onClose={closeUpgradeTree} />}
      </>
    )
  }

  if (screen === 'game' && game) {
    return (
      <>
        <GameScreen
          state={game}
          mode={mode}
          grade={game.grade}
          language={language}
          answer={answer}
          selectedTowerFamily={selectedTowerFamily}
          selectedTowerId={selectedTowerId}
          placementPosition={placementPosition}
          placementValid={placementValid}
          onAnswerChange={setAnswer}
          onSubmitAnswer={submit}
          onBoardClick={handleBoardClick}
          onBoardHover={handleBoardHover}
          onSelectTowerFamily={(family) => {
            setSelectedTowerFamily(family)
            setSelectedTowerId(null)
            setPlacementPosition(null)
            setPlacementValid(null)
          }}
          onSetTowerTargeting={(id, targeting: TargetMode) => {
            const current = gameRef.current
            if (current) commitGame(setTowerTargeting(current, id, targeting))
          }}
          onUpgradeTower={(id, path) => {
            const current = gameRef.current
            if (current) commitGame(upgradeTower(current, id, path))
          }}
          onSellTower={(id) => {
            const current = gameRef.current
            if (current) commitGame(sellTower(current, id))
            setSelectedTowerId(null)
          }}
          onSetPaused={(paused) => {
            const current = gameRef.current
            if (current) commitGame(setPaused(current, paused))
          }}
          onSetSpeed={(speed) => {
            const current = gameRef.current
            if (current) commitGame(setSpeed(current, speed))
          }}
          onCastBlizzard={() => {
            const current = gameRef.current
            if (current) commitGame(castBlizzard(current))
          }}
          onCastSimplify={() => {
            const current = gameRef.current
            if (current) commitGame(castSimplify(current))
          }}
          onStartWave={startWave}
          onBack={backToMenu}
          onReplay={() => startGame(mode, mapId, game.grade)}
          onNextLevel={nextLevel}
          onOpenUpgradeTree={openUpgradeTree}
          onSandboxSpawn={(settings) => {
            const current = gameRef.current
            if (current) commitGame(spawnEnemy(current, settings))
          }}
        />
        {upgradeTreeOpen && <TowerUpgradeTreeModal isOpen onClose={closeUpgradeTree} />}
      </>
    )
  }

  return (
    <>
      <MainMenu
        onTutorial={() => startGame('tutorial', 'tutorial')}
        onCampaign={() => setScreen('campaign')}
        onSandbox={() => startGame('sandbox', 'tutorial')}
        onArcade={() => startGame('arcade', 'tutorial')}
        onTowerUpgrades={() => setUpgradeTreeOpen(true)}
        onSettings={() => setSettingsOpen(true)}
      />
      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
      {upgradeTreeOpen && <TowerUpgradeTreeModal isOpen onClose={() => setUpgradeTreeOpen(false)} />}
    </>
  )
}
