import {
  Compass,
  GraduationCap,
  Rocket,
  Settings,
  SlidersHorizontal,
  Star,
  Trophy,
  User,
  Users,
  Zap,
} from 'lucide-react'
import { t } from '../data/i18n'
import { LESSONS } from '../data/lessons'
import type { ScreenRoute } from '../data/types'
import { getActiveProfile, useGameStore } from '../store/useGameStore'

export interface MainMenuProps {
  onNavigate: (route: ScreenRoute) => void
  onOpenProfiles: () => void
  onOpenHallOfFame: () => void
  onOpenSettings: () => void
}

export function MainMenu({
  onNavigate,
  onOpenProfiles,
  onOpenHallOfFame,
  onOpenSettings,
}: MainMenuProps) {
  const locale = useGameStore((s) => s.locale)
  const setLocale = useGameStore((s) => s.setLocale)
  const profiles = useGameStore((s) => s.profiles)
  const activeProfileId = useGameStore((s) => s.activeProfileId)
  const profile = getActiveProfile({ profiles, activeProfileId })

  const earnedStars = Object.values(profile.lessonStars).reduce((sum, n) => sum + n, 0)
  const maxStars = LESSONS.length * 3

  const modes: {
    key: string
    titleKey: string
    descKey: string
    bg: string
    badgeBg: string
    icon: React.ReactNode
    route: ScreenRoute
  }[] = [
    {
      key: 'academy',
      titleKey: 'modeAcademyTitle',
      descKey: 'modeAcademyDesc',
      bg: '#dcfce7',
      badgeBg: '#16a34a',
      icon: <GraduationCap className="h-6 w-6 text-white" aria-hidden="true" />,
      route: { name: 'academy' },
    },
    {
      key: 'arcade',
      titleKey: 'modeArcadeTitle',
      descKey: 'modeArcadeDesc',
      bg: '#fef9c3',
      badgeBg: '#ca8a04',
      icon: <Zap className="h-6 w-6 text-white" aria-hidden="true" />,
      route: { name: 'arcade' },
    },
    {
      key: 'campaign',
      titleKey: 'modeCampaignTitle',
      descKey: 'modeCampaignDesc',
      bg: '#dbeafe',
      badgeBg: '#2563eb',
      icon: <Rocket className="h-6 w-6 text-white" aria-hidden="true" />,
      route: { name: 'campaign' },
    },
    {
      key: 'custom',
      titleKey: 'modeCustomTitle',
      descKey: 'modeCustomDesc',
      bg: '#ffedd5',
      badgeBg: '#ea580c',
      icon: <SlidersHorizontal className="h-6 w-6 text-white" aria-hidden="true" />,
      route: { name: 'custom' },
    },
    {
      key: 'factoroids',
      titleKey: 'modeFactoroidsTitle',
      descKey: 'modeFactoroidsDesc',
      bg: '#f3e8ff',
      badgeBg: '#9333ea',
      icon: <Compass className="h-6 w-6 text-white" aria-hidden="true" />,
      route: { name: 'factoroids' },
    },
    {
      key: 'multiplayer',
      titleKey: 'modeMultiplayerTitle',
      descKey: 'modeMultiplayerDesc',
      bg: '#fee2e2',
      badgeBg: '#dc2626',
      icon: <Users className="h-6 w-6 text-white" aria-hidden="true" />,
      route: { name: 'multiplayerSetup' },
    },
  ]

  return (
    <div className="notebook-paper safe-area-shell min-h-dvh">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-3 py-4 sm:px-6 sm:py-8">
        {/* Top bar */}
        <header className="neo-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--ink)] bg-[#facc15] font-mono text-xl font-extrabold shadow-[2px_2px_0_#18181b] lg:h-14 lg:w-14 lg:text-2xl">
              10
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl lg:text-4xl">
                {t(locale, 'appName')}
              </h1>
              <p className="text-xs font-semibold text-[var(--muted)] sm:text-sm lg:text-base">
                {t(locale, 'appTagline')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenProfiles}
              className="neo-btn bg-[#dbeafe] px-3 text-sm"
            >
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full border border-[var(--ink)] text-white"
                style={{ backgroundColor: profile.avatarColor }}
              >
                <User className="h-3 w-3" aria-hidden="true" />
              </span>
              <span>{profile.name}</span>
            </button>

            <div className="neo-card-sm flex items-center gap-1.5 bg-[#fef9c3] px-2.5 py-1.5 font-mono text-xs font-extrabold">
              <Star className="h-4 w-4 fill-[#facc15] text-[var(--ink)]" aria-hidden="true" />
              <span>{t(locale, 'starsProgress', { earned: earnedStars, total: maxStars })}</span>
            </div>

            <button
              type="button"
              onClick={onOpenHallOfFame}
              aria-label={t(locale, 'hallOfFame')}
              className="neo-btn bg-white px-2.5 text-sm"
            >
              <Trophy className="h-4 w-4 text-[#ca8a04]" aria-hidden="true" />
              <span className="hidden sm:inline">{t(locale, 'hallOfFame')}</span>
            </button>

            <button
              type="button"
              onClick={() => setLocale(locale === 'fr' ? 'en' : 'fr')}
              className="neo-btn bg-[var(--paper-tint)] px-2.5 font-mono text-xs"
            >
              {locale.toUpperCase()}
            </button>

            <button
              type="button"
              onClick={onOpenSettings}
              aria-label={t(locale, 'settings')}
              className="neo-btn bg-white px-2.5"
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        {/* 6 TuxMath Mode Cards */}
        <main className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {modes.map((mode) => (
            <button
              key={mode.key}
              type="button"
              onClick={() => onNavigate(mode.route)}
              className="neo-card group flex min-h-40 flex-col items-start justify-between gap-5 p-5 text-left transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 lg:min-h-52 lg:p-7"
              style={{ backgroundColor: mode.bg }}
            >
              <div className="flex w-full items-center justify-between gap-3">
                <span
                  className="flex h-12 w-12 items-center justify-center rounded-xl border-2 border-[var(--ink)] shadow-[2px_2px_0_#18181b] lg:h-14 lg:w-14"
                  style={{ backgroundColor: mode.badgeBg }}
                >
                  {mode.icon}
                </span>
                <span className="rounded-full border-2 border-[var(--ink)] bg-white px-3 py-1 font-mono text-xs font-extrabold uppercase">
                  {t(locale, 'play')} →
                </span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-[var(--ink)] lg:text-2xl">{t(locale, mode.titleKey)}</h2>
                <p className="mt-1.5 text-sm font-medium text-[var(--muted)] lg:text-base">
                  {t(locale, mode.descKey)}
                </p>
              </div>
            </button>
          ))}
        </main>
      </div>
    </div>
  )
}
