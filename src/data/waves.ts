import { GRADES } from './types'
import type {
  ArcadeWaveDefinition,
  Grade,
  MapId,
  WaveDefinition,
  WaveSpawn,
} from './types'

export const CAMPAIGN_ROUNDS_BY_GRADE: Readonly<Record<Grade, number>> = {
  primaire: 30,
  college: 40,
  lycee: 50,
}

export function getCampaignRoundCount(grade: Grade): number {
  return CAMPAIGN_ROUNDS_BY_GRADE[grade]
}

export const TUTORIAL_WAVES: readonly WaveDefinition[] = [
  { number: 1, spawns: [{ archetype: 'normal', count: 5, intervalMs: 1800, startDelayMs: 0, minTerms: 1, maxTerms: 1 }] },
  { number: 2, spawns: [{ archetype: 'normal', count: 6, intervalMs: 1600, startDelayMs: 0, minTerms: 1, maxTerms: 2 }] },
  { number: 3, spawns: [{ archetype: 'fast', count: 5, intervalMs: 1400, startDelayMs: 0, minTerms: 1, maxTerms: 2 }] },
  { number: 4, spawns: [{ archetype: 'normal', count: 7, intervalMs: 1300, startDelayMs: 0, minTerms: 2, maxTerms: 2 }] },
  { number: 5, spawns: [{ archetype: 'tank', count: 3, intervalMs: 1900, startDelayMs: 0, minTerms: 2, maxTerms: 3 }] },
]

type CampaignMapId = Exclude<MapId, 'tutorial'>

const CAMPAIGN_MAP_IDS: readonly CampaignMapId[] = [
  'chapter1-01',
  'chapter1-02',
  'chapter1-03',
  'chapter1-04',
  'chapter1-05',
  'chapter1-06',
  'chapter1-07',
  'chapter1-08',
  'chapter1-09',
  'chapter1-10',
]

function createCampaignWaves(
  mapIndex: number,
  grade: Grade,
): readonly WaveDefinition[] {
  const totalRounds = CAMPAIGN_ROUNDS_BY_GRADE[grade]
  const gradeIndex = GRADES.indexOf(grade)

  return Array.from({ length: totalRounds }, (_, index) => {
    const number = index + 1
    const progressRatio = number / totalRounds
    const mapBoost = Math.floor(mapIndex / 3)
    const groups: WaveSpawn[] = []

    // Rounds 1-4: pure simple mental math (1-2 terms, no * or / yet)
    if (number <= 4) {
      groups.push({
        archetype: 'normal',
        count: 6 + number * 2 + mapBoost,
        intervalMs: Math.max(950, 1650 - number * 120),
        startDelayMs: 0,
        minTerms: number <= 2 ? 1 : 1,
        maxTerms: number <= 2 ? 1 : 2,
      })
      if (number >= 3) {
        groups.push({
          archetype: 'fast',
          count: 3 + number,
          intervalMs: 1200,
          startDelayMs: 1600,
          minTerms: 1,
          maxTerms: 2,
        })
      }
      return { number, spawns: groups }
    }

    // Round 5+: longer, denser, Bloons-style varied waves
    const maxTerms = Math.min(
      8,
      2 + Math.floor(progressRatio * 5) + Math.floor(gradeIndex * 0.8) + Math.floor(mapBoost * 0.5),
    )
    const baseInterval = Math.max(460, 1450 - number * 22 - mapIndex * 35)

    // Always include a stream of simple 1-2 term marbles so mental math stays rewarding
    groups.push({
      archetype: 'normal',
      count: 6 + Math.floor(number * 0.65) + mapBoost,
      intervalMs: baseInterval,
      startDelayMs: 0,
      minTerms: 1,
      maxTerms: Math.min(3, Math.max(2, Math.floor(maxTerms / 2))),
    })

    // Fast rushers (yellow/green layers)
    if (number >= 6 && number % 2 === 0) {
      groups.push({
        archetype: 'fast',
        count: 4 + Math.floor(number * 0.35),
        intervalMs: Math.max(380, baseInterval - 200),
        startDelayMs: 1800,
        minTerms: 1,
        maxTerms: Math.min(3, maxTerms),
      })
    }

    // Heavy Tanks (orange/red multi-layer expressions)
    if (number >= 7 && (number % 3 === 0 || number >= 15)) {
      groups.push({
        archetype: 'tank',
        count: 2 + Math.floor(number / 6) + Math.floor(mapIndex / 4),
        intervalMs: Math.max(950, baseInterval + 450),
        startDelayMs: 2400,
        minTerms: Math.max(3, maxTerms - 2),
        maxTerms: Math.min(9, maxTerms + 1),
      })
    }

    // Splitters
    if (number >= 9 && (number % 4 === 1 || number >= 20)) {
      groups.push({
        archetype: 'splitter',
        count: 2 + Math.floor(number / 8),
        intervalMs: 1450,
        startDelayMs: 3200,
        minTerms: 3,
        maxTerms: Math.min(7, maxTerms),
      })
    }

    // Milestone & Final Bosses every 10 rounds
    if (number % 10 === 0) {
      groups.push({
        archetype: 'boss',
        count: number === totalRounds && mapIndex >= 7 ? 2 : 1,
        intervalMs: 5500,
        startDelayMs: 3600,
        minTerms: Math.min(9, 5 + Math.floor(number / 10) + gradeIndex),
        maxTerms: Math.min(10, 6 + Math.floor(number / 10) + gradeIndex),
      })
    }

    return { number, spawns: groups }
  })
}

export const CAMPAIGN_WAVES: Readonly<
  Record<CampaignMapId, readonly WaveDefinition[]>
> = Object.fromEntries(
  CAMPAIGN_MAP_IDS.map((id, index) => [id, createCampaignWaves(index, 'primaire')]),
) as Record<CampaignMapId, readonly WaveDefinition[]>

export const CAMPAIGN_WAVES_BY_GRADE: Readonly<
  Record<CampaignMapId, Readonly<Record<Grade, readonly WaveDefinition[]>>>
> = Object.fromEntries(
  CAMPAIGN_MAP_IDS.map((id, index) => [
    id,
    Object.fromEntries(
      GRADES.map((grade) => [grade, createCampaignWaves(index, grade)]),
    ),
  ]),
) as Readonly<
  Record<CampaignMapId, Readonly<Record<Grade, readonly WaveDefinition[]>>>
>

export function getCampaignWaves(
  mapId: CampaignMapId,
  grade: Grade,
): readonly WaveDefinition[] {
  return CAMPAIGN_WAVES_BY_GRADE[mapId][grade]
}

export const ARCADE_WAVE_RULES = {
  bossEvery: 10,
  countPerWave: 5,
  intervalFloorMs: 380,
  intervalReductionMs: 30,
  baseIntervalMs: 1550,
  termsPerThreeWaves: 1,
  maxTerms: 12,
} as const

export function createArcadeWave(
  waveNumber: number,
  grade: Grade,
): ArcadeWaveDefinition {
  if (!Number.isInteger(waveNumber) || waveNumber < 1) {
    throw new RangeError('waveNumber must be a positive integer')
  }
  const gradeIndex = GRADES.indexOf(grade)
  if (gradeIndex < 0) throw new RangeError('grade is not supported')

  const difficulty = waveNumber + gradeIndex * 2
  const maxTerms = Math.min(
    ARCADE_WAVE_RULES.maxTerms,
    (waveNumber <= 2 ? 1 : 2) +
      gradeIndex +
      Math.floor((waveNumber - 1) / ARCADE_WAVE_RULES.termsPerThreeWaves),
  )
  const intervalMs = Math.max(
    ARCADE_WAVE_RULES.intervalFloorMs,
    ARCADE_WAVE_RULES.baseIntervalMs -
      waveNumber * ARCADE_WAVE_RULES.intervalReductionMs,
  )
  const bossWave = waveNumber % ARCADE_WAVE_RULES.bossEvery === 0
  const spawns: ArcadeWaveDefinition['spawns'][number][] = [
    {
      archetype: 'normal',
      count: ARCADE_WAVE_RULES.countPerWave + Math.floor(waveNumber * 0.7),
      intervalMs,
      startDelayMs: 0,
      minTerms: 1,
      maxTerms: Math.min(4, maxTerms),
    },
  ]
  if (waveNumber >= 4) {
    spawns.push({
      archetype: waveNumber % 2 === 0 ? 'fast' : 'tank',
      count: 2 + Math.floor(waveNumber / 3),
      intervalMs: Math.max(420, intervalMs + 200),
      startDelayMs: 1100,
      minTerms: Math.max(1, maxTerms - 2),
      maxTerms: Math.min(9, maxTerms),
    })
  }
  if (waveNumber >= 7) {
    spawns.push({
      archetype: 'splitter',
      count: 1 + Math.floor(waveNumber / 6),
      intervalMs: 1400,
      startDelayMs: 2200,
      minTerms: 3,
      maxTerms: Math.min(8, maxTerms),
    })
  }
  if (bossWave) {
    spawns.push({
      archetype: 'boss',
      count: 1 + Math.floor(waveNumber / 25),
      intervalMs: 4500,
      startDelayMs: 3000,
      minTerms: Math.max(6, maxTerms - 1),
      maxTerms: Math.max(7, maxTerms),
    })
  }
  return { number: waveNumber, grade, difficulty, spawns }
}
