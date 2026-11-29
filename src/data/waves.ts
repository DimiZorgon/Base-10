import { GRADES } from './types'
import type {
  ArcadeWaveDefinition,
  Grade,
  MapId,
  WaveDefinition,
  WaveSpawn,
} from './types'

export const TUTORIAL_WAVES: readonly WaveDefinition[] = [
  { number: 1, spawns: [{ archetype: 'normal', count: 2, intervalMs: 2600, startDelayMs: 0, minTerms: 2, maxTerms: 2 }] },
  { number: 2, spawns: [{ archetype: 'normal', count: 3, intervalMs: 2200, startDelayMs: 0, minTerms: 2, maxTerms: 3 }] },
  { number: 3, spawns: [{ archetype: 'fast', count: 2, intervalMs: 1900, startDelayMs: 0, minTerms: 1, maxTerms: 2 }] },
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
  const gradeIndex = GRADES.indexOf(grade)
  const difficulty = mapIndex + 1 + gradeIndex
  return Array.from({ length: 5 }, (_, index) => {
    const number = index + 1
    const terms = Math.min(
      7,
      2 + Math.floor((mapIndex + 1) / 3) + Math.floor(index / 2) + gradeIndex,
    )
    const groups: WaveSpawn[] = []
    groups.push({
      archetype: 'normal',
      count: 2 + difficulty + index,
      intervalMs: Math.max(700, 1800 - difficulty * 60 - index * 75),
      startDelayMs: 0,
      minTerms: Math.max(2, terms - 1),
      maxTerms: terms,
    })
    if (number >= 2) {
      groups.push({
        archetype: number === 5 && difficulty >= 6 ? 'boss' : number % 2 === 0 ? 'fast' : 'tank',
        count: number === 5 && difficulty >= 6 ? 1 : 1 + Math.floor(difficulty / 3),
        intervalMs: 2100,
        startDelayMs: 1000,
        minTerms: number === 5 && difficulty >= 6 ? 6 : Math.max(1, terms - 1),
        maxTerms: number === 5 && difficulty >= 6 ? 9 : Math.min(7, terms + 1),
      })
    }
    if (difficulty >= 5 && number >= 3) {
      groups.push({
        archetype: 'splitter',
        count: 1 + Math.floor(difficulty / 4),
        intervalMs: 2500,
        startDelayMs: 2200,
        minTerms: 3,
        maxTerms: Math.min(7, terms + 1),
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
  bossEvery: 5,
  countPerWave: 2,
  intervalFloorMs: 400,
  intervalReductionMs: 45,
  baseIntervalMs: 1800,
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
    2 +
      gradeIndex * 2 +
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
      archetype: bossWave ? 'boss' : waveNumber % 4 === 0 ? 'tank' : 'normal',
      count: bossWave ? 1 : ARCADE_WAVE_RULES.countPerWave + Math.floor(waveNumber / 2),
      intervalMs,
      startDelayMs: 0,
      minTerms: bossWave ? Math.max(6, maxTerms - 1) : Math.max(1, maxTerms - 1),
      maxTerms: bossWave ? Math.max(6, maxTerms) : maxTerms,
    },
  ]
  if (waveNumber >= 3 && !bossWave) {
    spawns.push({
      archetype: waveNumber % 2 === 0 ? 'fast' : 'splitter',
      count: Math.max(1, Math.floor(waveNumber / 3)),
      intervalMs: Math.max(550, intervalMs + 250),
      startDelayMs: 900,
      minTerms: 1,
      maxTerms: Math.max(2, Math.min(5, maxTerms)),
    })
  }
  return { number: waveNumber, grade, difficulty, spawns }
}
