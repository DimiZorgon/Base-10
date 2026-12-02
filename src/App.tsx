import { Award, Play, Rocket, Users } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { AcademyScreen } from './components/AcademyScreen'
import { ArcadeScreen } from './components/ArcadeScreen'
import { CampaignScreen } from './components/CampaignScreen'
import { CometGameScreen } from './components/CometGameScreen'
import { CustomGameScreen } from './components/CustomGameScreen'
import { FactoroidsScreen } from './components/FactoroidsScreen'
import { HallOfFameModal } from './components/HallOfFameModal'
import { MainMenu } from './components/MainMenu'
import { MultiplayerSetupScreen } from './components/MultiplayerSetupScreen'
import { ProfileModal } from './components/ProfileModal'
import { SettingsModal } from './components/SettingsModal'
import { getArcadePreset } from './data/arcade'
import { CAMPAIGN_CHAPTERS } from './data/campaign'
import { t } from './data/i18n'
import { LESSONS } from './data/lessons'
import type { CometGameStats, CometSessionConfig, ScreenRoute } from './data/types'
import { getRouteSeoMeta, parsePathToRoute, routeToPath } from './router'
import { useGameStore } from './store/useGameStore'

export default function App() {
  const locale = useGameStore((s) => s.locale)
  const [route, setRouteState] = useState<ScreenRoute>(() =>
    typeof window !== 'undefined' ? parsePathToRoute(window.location.pathname) : { name: 'menu' },
  )
  const [sessionInstanceKey, setSessionInstanceKey] = useState(0)
  const [profilesOpen, setProfilesOpen] = useState(false)
  const [hallOpen, setHallOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const navigate = useCallback((nextRoute: ScreenRoute, replace = false) => {
    setRouteState(nextRoute)
    if (typeof window !== 'undefined') {
      const targetPath = routeToPath(nextRoute)
      if (window.location.pathname !== targetPath) {
        if (replace) {
          window.history.replaceState(null, '', targetPath)
        } else {
          window.history.pushState(null, '', targetPath)
        }
      }
    }
  }, [])

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      setSessionInstanceKey((k) => k + 1)
      setRouteState(parsePathToRoute(window.location.pathname))
    }
    window.addEventListener('popstate', onPopState)
    return () => window.removeEventListener('popstate', onPopState)
  }, [])

  // Sync <html lang>, <title>, <meta description>, <link canonical>, and og:url per route
  useEffect(() => {
    const seo = getRouteSeoMeta(route, locale)
    document.documentElement.lang = locale
    document.title = seo.title

    const descTag = document.querySelector('meta[name="description"]')
    if (descTag) descTag.setAttribute('content', seo.description)

    const canonicalTag = document.querySelector('link[rel="canonical"]')
    if (canonicalTag) canonicalTag.setAttribute('href', seo.canonicalUrl)

    const ogUrlTag = document.querySelector('meta[property="og:url"]')
    if (ogUrlTag) ogUrlTag.setAttribute('content', seo.canonicalUrl)
  }, [locale, route])

  const launchCometSession = (session: CometSessionConfig) => {
    setSessionInstanceKey((k) => k + 1)
    navigate({ name: 'cometGame', session })
  }

  const handleMultiplayerTurnComplete = (
    session: Extract<CometSessionConfig, { kind: 'multiplayer' }>,
    stats: CometGameStats,
  ) => {
    const currentPlayer = session.activePlayers[session.currentPlayerIndex]
    const updatedScores = {
      ...session.scores,
      [currentPlayer]: (session.scores[currentPlayer] ?? 0) + stats.score,
    }

    if (session.currentPlayerIndex + 1 < session.activePlayers.length) {
      navigate(
        {
          name: 'multiplayerHandoff',
          session: {
            ...session,
            scores: updatedScores,
            currentPlayerIndex: session.currentPlayerIndex + 1,
          },
        },
        true,
      )
      return
    }

    // Round finished
    if (session.multiplayer.mode === 'scoreSweep') {
      if (session.currentRound < session.multiplayer.rounds) {
        navigate(
          {
            name: 'multiplayerHandoff',
            session: {
              ...session,
              scores: updatedScores,
              currentRound: session.currentRound + 1,
              currentPlayerIndex: 0,
            },
          },
          true,
        )
        return
      }
      const results = session.multiplayer.players
        .map((playerName) => ({
          playerName,
          score: updatedScores[playerName] ?? 0,
          eliminated: false,
        }))
        .sort((a, b) => b.score - a.score)
      navigate({ name: 'multiplayerPodium', results, mode: 'scoreSweep' }, true)
      return
    }

    // Elimination: eliminate lowest scorer among activePlayers
    let lowestPlayer = session.activePlayers[0]
    let lowestScore = updatedScores[lowestPlayer] ?? 0
    for (const p of session.activePlayers) {
      const sc = updatedScores[p] ?? 0
      if (sc <= lowestScore) {
        lowestScore = sc
        lowestPlayer = p
      }
    }
    const nextEliminated = [...session.eliminated, lowestPlayer]
    const nextActive = session.activePlayers.filter((p) => p !== lowestPlayer)

    if (nextActive.length <= 1) {
      const results = session.multiplayer.players
        .map((playerName) => ({
          playerName,
          score: updatedScores[playerName] ?? 0,
          eliminated: nextEliminated.includes(playerName),
        }))
        .sort((a, b) => Number(a.eliminated) - Number(b.eliminated) || b.score - a.score)
      navigate({ name: 'multiplayerPodium', results, mode: 'elimination' }, true)
      return
    }

    navigate(
      {
        name: 'multiplayerHandoff',
        session: {
          ...session,
          scores: updatedScores,
          activePlayers: nextActive,
          eliminated: nextEliminated,
          currentRound: session.currentRound + 1,
          currentPlayerIndex: 0,
        },
      },
      true,
    )
  }

  const renderScreen = () => {
    switch (route.name) {
      case 'menu':
        return (
          <MainMenu
            onNavigate={navigate}
            onOpenProfiles={() => setProfilesOpen(true)}
            onOpenHallOfFame={() => setHallOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )

      case 'academy':
        return (
          <AcademyScreen
            onBack={() => navigate({ name: 'menu' })}
            onStartLesson={(lesson) => launchCometSession({ kind: 'academy', lesson })}
          />
        )

      case 'arcade':
        return (
          <ArcadeScreen
            onBack={() => navigate({ name: 'menu' })}
            onStartArcade={(preset) => launchCometSession({ kind: 'arcade', preset })}
            onOpenHallOfFame={() => setHallOpen(true)}
          />
        )

      case 'campaign':
        return (
          <CampaignScreen
            onBack={() => navigate({ name: 'menu' })}
            onStartStage={(chapterIndex, stageIndex, chapter, stage) =>
              launchCometSession({
                kind: 'campaign',
                chapterIndex,
                stageIndex,
                chapter,
                stage,
              })
            }
          />
        )

      case 'custom':
        return (
          <CustomGameScreen
            onBack={() => navigate({ name: 'menu' })}
            onStartCustom={(custom) => launchCometSession({ kind: 'custom', custom })}
          />
        )

      case 'factoroids':
        return (
          <FactoroidsScreen
            initialMode={route.mode}
            onSelectMode={(mode) => navigate({ name: 'factoroids', mode })}
            onBack={() => navigate({ name: 'menu' })}
          />
        )

      case 'multiplayerSetup':
        return (
          <MultiplayerSetupScreen
            onBack={() => navigate({ name: 'menu' })}
            onStartMultiplayer={(multiplayer) => {
              const scores: Record<string, number> = {}
              for (const p of multiplayer.players) scores[p] = 0
              const session: CometSessionConfig = {
                kind: 'multiplayer',
                multiplayer,
                preset: getArcadePreset(multiplayer.difficulty),
                currentRound: 1,
                currentPlayerIndex: 0,
                activePlayers: [...multiplayer.players],
                scores,
                eliminated: [],
              }
              navigate({ name: 'multiplayerHandoff', session }, true)
            }}
          />
        )

      case 'multiplayerHandoff': {
        if (route.session.kind !== 'multiplayer') return null
        const s = route.session
        const player = s.activePlayers[s.currentPlayerIndex]
        return (
          <div className="notebook-paper safe-area-shell flex min-h-dvh items-center justify-center p-4">
            <div className="neo-card w-full max-w-md space-y-5 bg-white p-6 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[var(--ink)] bg-[#fef08a] shadow-[3px_3px_0_#18181b]">
                <Users className="h-7 w-7" aria-hidden="true" />
              </div>
              <div>
                <p className="eyebrow">{t(locale, 'handoffTitle')}</p>
                <h1 className="text-2xl font-bold">
                  {t(locale, 'handoffRound', { round: s.currentRound, player })}
                </h1>
                <p className="mt-2 text-sm font-medium text-[var(--muted)]">
                  {t(locale, 'handoffHint')}
                </p>
              </div>
              <div className="neo-card-sm space-y-1.5 bg-[var(--paper-card)] p-3 text-left text-xs font-mono">
                {s.multiplayer.players.map((pName) => (
                  <div key={pName} className="flex items-center justify-between font-bold">
                    <span className={s.eliminated.includes(pName) ? 'line-through opacity-50' : ''}>
                      {pName}
                    </span>
                    <span>{s.scores[pName] ?? 0}</span>
                  </div>
                ))}
              </div>
              <div className="flex justify-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'menu' })}
                  className="neo-btn px-4 text-sm"
                >
                  {t(locale, 'quit')}
                </button>
                <button
                  type="button"
                  onClick={() => launchCometSession(s)}
                  className="neo-btn bg-[#4ade80] px-5 text-sm"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{t(locale, 'handoffReady')}</span>
                </button>
              </div>
            </div>
          </div>
        )
      }

      case 'multiplayerPodium':
        return (
          <div className="notebook-paper safe-area-shell flex min-h-dvh items-center justify-center p-4">
            <div className="neo-card w-full max-w-lg space-y-5 bg-white p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--ink)] bg-[#facc15] shadow-[2px_2px_0_#18181b]">
                  <Award className="h-6 w-6" aria-hidden="true" />
                </span>
                <h1 className="text-2xl font-bold">{t(locale, 'podiumTitle')}</h1>
              </div>

              <ol className="space-y-2.5">
                {route.results.map((entry, idx) => (
                  <li
                    key={entry.playerName}
                    className={`neo-card-sm flex items-center justify-between p-3.5 ${
                      idx === 0 ? 'bg-[#fef08a]' : 'bg-[var(--paper-card)]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-lg font-extrabold">#{idx + 1}</span>
                      <div>
                        <div className="font-bold">{entry.playerName}</div>
                        {idx === 0 && (
                          <span className="font-mono text-xs font-extrabold text-[#16a34a]">
                            {t(locale, 'winnerBadge')}
                          </span>
                        )}
                        {entry.eliminated && (
                          <span className="font-mono text-xs font-bold text-[#dc2626]">
                            {t(locale, 'eliminatedBadge')}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-xl font-extrabold text-[var(--blue)]">
                      {entry.score}
                    </span>
                  </li>
                ))}
              </ol>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => navigate({ name: 'multiplayerSetup' })}
                  className="neo-btn bg-[#fef08a] px-4 text-sm"
                >
                  <Rocket className="h-4 w-4" aria-hidden="true" />
                  <span>{t(locale, 'replay')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate({ name: 'menu' })}
                  className="neo-btn bg-[#4ade80] px-4 text-sm"
                >
                  {t(locale, 'menu')}
                </button>
              </div>
            </div>
          </div>
        )

      case 'cometGame': {
        const session = route.session
        let hasNext = false
        let onNext: (() => void) | undefined

        if (session.kind === 'academy') {
          const idx = LESSONS.findIndex((l) => l.id === session.lesson.id)
          if (idx >= 0 && idx + 1 < LESSONS.length) {
            hasNext = true
            onNext = () => launchCometSession({ kind: 'academy', lesson: LESSONS[idx + 1] })
          }
        } else if (session.kind === 'campaign') {
          const curChapter = CAMPAIGN_CHAPTERS[session.chapterIndex]
          if (curChapter && session.stageIndex + 1 < curChapter.stages.length) {
            hasNext = true
            onNext = () =>
              launchCometSession({
                kind: 'campaign',
                chapterIndex: session.chapterIndex,
                stageIndex: session.stageIndex + 1,
                chapter: curChapter,
                stage: curChapter.stages[session.stageIndex + 1],
              })
          } else if (session.chapterIndex + 1 < CAMPAIGN_CHAPTERS.length) {
            const nextChapter = CAMPAIGN_CHAPTERS[session.chapterIndex + 1]
            hasNext = true
            onNext = () =>
              launchCometSession({
                kind: 'campaign',
                chapterIndex: session.chapterIndex + 1,
                stageIndex: 0,
                chapter: nextChapter,
                stage: nextChapter.stages[0],
              })
          }
        }

        const exitTarget: ScreenRoute =
          session.kind === 'academy'
            ? { name: 'academy' }
            : session.kind === 'arcade'
              ? { name: 'arcade' }
              : session.kind === 'campaign'
                ? { name: 'campaign' }
                : session.kind === 'custom'
                  ? { name: 'custom' }
                  : { name: 'menu' }

        return (
          <CometGameScreen
            key={`${session.kind}-${sessionInstanceKey}`}
            session={session}
            onExit={() => navigate(exitTarget)}
            onReplay={() => launchCometSession(session)}
            hasNext={hasNext}
            onNext={onNext}
            onFinishMultiplayerTurn={
              session.kind === 'multiplayer'
                ? (stats) => handleMultiplayerTurnComplete(session, stats)
                : undefined
            }
          />
        )
      }
    }
  }

  return (
    <>
      {renderScreen()}
      <ProfileModal open={profilesOpen} onClose={() => setProfilesOpen(false)} />
      <HallOfFameModal open={hallOpen} onClose={() => setHallOpen(false)} />
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </>
  )
}
