import { ARCADE_PRESETS } from './data/arcade'
import { CAMPAIGN_CHAPTERS } from './data/campaign'
import { getLessonById } from './data/lessons'
import type { FactoroidsMode, Locale, ScreenRoute } from './data/types'

export const SITE_ORIGIN = 'https://base-10.noullez.com'

function normalizePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '')
  return clean === '' ? '/' : clean.toLowerCase()
}

export function parsePathToRoute(pathname: string): ScreenRoute {
  const path = normalizePath(pathname)
  if (path === '/') return { name: 'menu' }

  const segments = path.slice(1).split('/')
  const [first, second, third] = segments

  if (first === 'academie') {
    if (second) {
      const lesson = getLessonById(second)
      if (lesson) {
        return { name: 'cometGame', session: { kind: 'academy', lesson } }
      }
    }
    return { name: 'academy' }
  }

  if (first === 'arcade') {
    if (second) {
      const preset = ARCADE_PRESETS.find((p) => p.id === second)
      if (preset) {
        return { name: 'cometGame', session: { kind: 'arcade', preset } }
      }
    }
    return { name: 'arcade' }
  }

  if (first === 'campagne') {
    if (second && third) {
      const chapterIndex = CAMPAIGN_CHAPTERS.findIndex((c) => c.id === second)
      if (chapterIndex >= 0) {
        const chapter = CAMPAIGN_CHAPTERS[chapterIndex]
        const stageIndex = chapter.stages.findIndex((s) => s.id === third)
        if (stageIndex >= 0) {
          return {
            name: 'cometGame',
            session: {
              kind: 'campaign',
              chapterIndex,
              stageIndex,
              chapter,
              stage: chapter.stages[stageIndex],
            },
          }
        }
      }
    }
    return { name: 'campaign' }
  }

  if (first === 'personnalise') {
    return { name: 'custom' }
  }

  if (first === 'factoroids') {
    if (second === 'factors' || second === 'fractions') {
      return { name: 'factoroids', mode: second as FactoroidsMode }
    }
    return { name: 'factoroids' }
  }

  if (first === 'multijoueur') {
    return { name: 'multiplayerSetup' }
  }

  return { name: 'menu' }
}

export function routeToPath(route: ScreenRoute): string {
  switch (route.name) {
    case 'menu':
      return '/'
    case 'academy':
      return '/academie'
    case 'arcade':
      return '/arcade'
    case 'campaign':
      return '/campagne'
    case 'custom':
      return '/personnalise'
    case 'factoroids':
      return route.mode ? `/factoroids/${route.mode}` : '/factoroids'
    case 'multiplayerSetup':
    case 'multiplayerHandoff':
    case 'multiplayerPodium':
      return '/multijoueur'
    case 'cometGame': {
      const s = route.session
      if (s.kind === 'academy') return `/academie/${s.lesson.id}`
      if (s.kind === 'arcade') return `/arcade/${s.preset.id}`
      if (s.kind === 'campaign') return `/campagne/${s.chapter.id}/${s.stage.id}`
      if (s.kind === 'custom') return '/personnalise'
      return '/multijoueur'
    }
  }
}

export interface RouteSeoMeta {
  title: string
  description: string
  canonicalUrl: string
}

export function getRouteSeoMeta(route: ScreenRoute, locale: Locale): RouteSeoMeta {
  const path = routeToPath(route)
  const canonicalUrl = path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`

  if (route.name === 'academy') {
    return {
      title:
        locale === 'fr'
          ? 'Académie (52 leçons) — Base-10'
          : 'Training Academy (52 Lessons) — Base-10',
      description:
        locale === 'fr'
          ? '52 leçons progressives de calcul mental (addition, soustraction, multiplication, division, relatifs, trous et PEMDAS) sur Base-10.'
          : '52 progressive mental math lessons covering addition, subtraction, multiplication, division, negatives, missing numbers, and PEMDAS.',
      canonicalUrl,
    }
  }

  if (route.name === 'arcade') {
    return {
      title: locale === 'fr' ? 'Mode Arcade & Hall of Fame — Base-10' : 'Arcade Mode & Hall of Fame — Base-10',
      description:
        locale === 'fr'
          ? 'Défends tes 4 pupitres sur 5 difficultés infinies (Élève Cadet à Commando) et entre au Hall of Fame Base-10.'
          : 'Defend your 4 student desks across 5 endless difficulty tiers from Class Cadet to Commando.',
      canonicalUrl,
    }
  }

  if (route.name === 'campaign') {
    return {
      title: locale === 'fr' ? 'Campagne Défense de la Classe — Base-10' : 'Classroom Defense Campaign — Base-10',
      description:
        locale === 'fr'
          ? '5 chapitres scénarisés en style salle de classe BD pour repousser les avions en papier mathématiques.'
          : '5 scripted comic classroom chapters to defend student desks against paper plane math waves.',
      canonicalUrl,
    }
  }

  if (route.name === 'custom') {
    return {
      title: locale === 'fr' ? 'Partie Personnalisée — Base-10' : 'Custom Math Game — Base-10',
      description:
        locale === 'fr'
          ? 'Configure librement opérations, plages de nombres, formats, vitesse et nombre d’avions en papier sur Base-10.'
          : 'Customize math operations, number ranges, question formats, speed, and paper plane count.',
      canonicalUrl,
    }
  }

  if (route.name === 'factoroids') {
    const subTitle =
      route.mode === 'factors'
        ? locale === 'fr'
          ? 'Factoroids Mode Facteurs — Base-10'
          : 'Factoroids Factors Mode — Base-10'
        : route.mode === 'fractions'
          ? locale === 'fr'
            ? 'Factoroids Mode Fractions — Base-10'
            : 'Factoroids Fractions Mode — Base-10'
          : locale === 'fr'
            ? 'Factoroids ! (Facteurs & Fractions) — Base-10'
            : 'Factoroids! (Factors & Fractions) — Base-10'
    return {
      title: subTitle,
      description:
        locale === 'fr'
          ? 'Pilote ton avion-compas et fragmente les boulettes de papier en facteurs premiers ou réduis les fractions.'
          : 'Pilot your compass paper plane to split composite paper balls into primes or simplify fractions.',
      canonicalUrl,
    }
  }

  if (
    route.name === 'multiplayerSetup' ||
    route.name === 'multiplayerHandoff' ||
    route.name === 'multiplayerPodium'
  ) {
    return {
      title: locale === 'fr' ? 'Multijoueur Local (2–4 joueurs) — Base-10' : 'Local Multiplayer (2–4 Players) — Base-10',
      description:
        locale === 'fr'
          ? 'Affrontez-vous à 2, 3 ou 4 élèves sur le même écran en mode Course au score ou Élimination.'
          : 'Compete with 2 to 4 players in hotseat Score Sweep or Elimination math tournaments.',
      canonicalUrl,
    }
  }

  if (route.name === 'cometGame') {
    const s = route.session
    if (s.kind === 'academy') {
      return {
        title: `${s.lesson.title[locale]} — Base-10`,
        description: s.lesson.description[locale],
        canonicalUrl,
      }
    }
    if (s.kind === 'arcade') {
      return {
        title: `Arcade ${s.preset.title[locale]} — Base-10`,
        description: s.preset.subtitle[locale],
        canonicalUrl,
      }
    }
    if (s.kind === 'campaign') {
      return {
        title: `${s.stage.title[locale]} — Base-10`,
        description: s.stage.missionBrief[locale],
        canonicalUrl,
      }
    }
  }

  return {
    title:
      locale === 'fr'
        ? 'Base-10 — Jeu éducatif de calcul mental façon TuxMath | Salle de classe BD'
        : 'Base-10 — Mental Math Classroom Defense Game (TuxMath Edition)',
    description:
      locale === 'fr'
        ? 'Base-10 est un jeu éducatif gratuit de calcul mental inspiré de TuxMath en style salle de classe BD : 52 leçons progressives, Arcade, Campagne, Factoroids et Multijoueur local.'
        : 'Base-10 is a free comic classroom mental math game inspired by TuxMath: 52 lessons, Arcade, Campaign, Factoroids, and local multiplayer.',
    canonicalUrl: `${SITE_ORIGIN}/`,
  }
}
