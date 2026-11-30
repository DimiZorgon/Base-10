import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import {
  CAMPAIGN_MAPS,
  GRADES,
  LANGUAGES,
  MAPS_BY_ID,
  TOWER_STAGES,
  TOWER_UPGRADE_NODES,
} from '../data'
import type {
  Grade,
  Language,
  MapId,
  StageUpgradeNode,
  TowerFamilyId,
  TowerStageId,
  UpgradeTier,
} from '../data'

export const SAVE_VERSION = 3 as const
export const GAME_STORE_STORAGE_KEY = 'base-10-save'
export const MAX_SAVE_JSON_CHARS = 100_000

export type Medal = 'bronze' | 'silver' | 'gold'
export interface MapCompletion {
  completed: boolean
  medal: Medal
}
export type MapProgress = Partial<Record<Grade, MapCompletion>>
export interface ArcadeBest {
  wave: number
  score: number
}
export interface PersistedSaveState {
  grade: Grade
  language: Language
  muted: boolean
  autoStart: boolean
  unlockedMaps: MapId[]
  mapProgress: Partial<Record<MapId, MapProgress>>
  towerXp: Record<TowerFamilyId, number>
  unlockedUpgrades: string[]
  arcadeBest: ArcadeBest
}
export interface GameSaveData {
  version: typeof SAVE_VERSION
  state: PersistedSaveState
}
export type SaveImportResult =
  | { success: true }
  | { success: false; error: string }

export interface GameStore extends PersistedSaveState {
  setGrade: (grade: Grade) => void
  setLanguage: (language: Language) => void
  setMuted: (muted: boolean) => void
  setAutoStart: (autoStart: boolean) => void
  recordMapCompletion: (mapId: MapId, grade: Grade, medal: Medal) => void
  addTowerXp: (family: TowerFamilyId, amount: number) => void
  unlockUpgrade: (
    family: TowerFamilyId,
    stage: TowerStageId,
    tier: UpgradeTier,
  ) => boolean
  setArcadeBest: (best: ArcadeBest) => void
  exportSave: () => string
  importSave: (json: string) => SaveImportResult
  resetSave: () => void
}

const INITIAL_UPGRADES = TOWER_UPGRADE_NODES
  .filter((node) => node.tier === 1)
  .map((node) => node.id)

export function createDefaultSaveState(): PersistedSaveState {
  return {
    grade: 'primaire',
    language: 'fr',
    muted: false,
    autoStart: false,
    unlockedMaps: ['tutorial', 'chapter1-01'],
    mapProgress: {},
    towerXp: { add: 0, sub: 0, eq: 0 },
    unlockedUpgrades: [...INITIAL_UPGRADES],
    arcadeBest: { wave: 0, score: 0 },
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function hasExactKeys(
  value: Record<string, unknown>,
  expectedKeys: readonly string[],
): boolean {
  const keys = Object.keys(value)
  return keys.length === expectedKeys.length &&
    expectedKeys.every((key) => Object.hasOwn(value, key))
}

function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0
}

const SAVE_STATE_KEYS = [
  'grade',
  'language',
  'muted',
  'autoStart',
  'unlockedMaps',
  'mapProgress',
  'towerXp',
  'unlockedUpgrades',
  'arcadeBest',
] as const
const KNOWN_MAP_IDS = new Set(Object.keys(MAPS_BY_ID))
const KNOWN_UPGRADES = new Map<string, StageUpgradeNode>(
  TOWER_UPGRADE_NODES.map((node) => [node.id, node]),
)

function validateProgress(value: unknown): value is PersistedSaveState['mapProgress'] {
  if (!isRecord(value)) return false
  for (const [mapId, progress] of Object.entries(value)) {
    if (!KNOWN_MAP_IDS.has(mapId) || !isRecord(progress)) return false
    for (const [grade, completion] of Object.entries(progress)) {
      if (!GRADES.includes(grade as Grade) || !isRecord(completion)) return false
      if (
        !hasExactKeys(completion, ['completed', 'medal']) ||
        completion.completed !== true ||
        !['bronze', 'silver', 'gold'].includes(String(completion.medal))
      ) {
        return false
      }
    }
  }
  return true
}

function validateSaveState(value: unknown): value is PersistedSaveState {
  if (!isRecord(value) || !hasExactKeys(value, SAVE_STATE_KEYS)) return false
  if (
    !GRADES.includes(value.grade as Grade) ||
    !LANGUAGES.includes(value.language as Language) ||
    typeof value.muted !== 'boolean' ||
    typeof value.autoStart !== 'boolean' ||
    !Array.isArray(value.unlockedMaps) ||
    !value.unlockedMaps.every(
      (id): id is MapId => typeof id === 'string' && KNOWN_MAP_IDS.has(id),
    ) ||
    new Set(value.unlockedMaps).size !== value.unlockedMaps.length ||
    !value.unlockedMaps.includes('tutorial') ||
    !value.unlockedMaps.includes('chapter1-01') ||
    !validateProgress(value.mapProgress)
  ) {
    return false
  }

  if (
    !isRecord(value.towerXp) ||
    !hasExactKeys(value.towerXp, ['add', 'sub', 'eq']) ||
    !Object.values(value.towerXp).every(isNonNegativeInteger)
  ) {
    return false
  }

  if (
    !Array.isArray(value.unlockedUpgrades) ||
    !value.unlockedUpgrades.every(
      (id): id is string => typeof id === 'string' && KNOWN_UPGRADES.has(id),
    ) ||
    new Set(value.unlockedUpgrades).size !== value.unlockedUpgrades.length
  ) {
    return false
  }

  const unlockedMapIds = new Set(value.unlockedMaps)
  for (const [mapId, gradeProgress] of Object.entries(value.mapProgress)) {
    if (
      Object.values(gradeProgress ?? {}).some((completion) => completion.completed) &&
      !unlockedMapIds.has(mapId as MapId)
    ) {
      return false
    }
  }
  for (let index = 1; index < CAMPAIGN_MAPS.length; index += 1) {
    const mapId = CAMPAIGN_MAPS[index].id
    if (!unlockedMapIds.has(mapId)) continue
    const previousMap = CAMPAIGN_MAPS[index - 1]
    const previousCompleted = Object.values(value.mapProgress[previousMap.id] ?? {})
      .some((completion) => completion.completed)
    if (!previousCompleted) return false
  }

  const unlocked = new Set(value.unlockedUpgrades)
  for (const node of TOWER_UPGRADE_NODES) {
    if (node.tier === 1 && !unlocked.has(node.id)) return false
    if (
      unlocked.has(node.id) &&
      node.tier > 1 &&
      !unlocked.has(`${node.stage}:${node.tier - 1}`)
    ) {
      return false
    }
  }

  return (
    isRecord(value.arcadeBest) &&
    hasExactKeys(value.arcadeBest, ['wave', 'score']) &&
    isNonNegativeInteger(value.arcadeBest.wave) &&
    isNonNegativeInteger(value.arcadeBest.score)
  )
}

export function validateSave(value: unknown): value is GameSaveData {
  return (
    isRecord(value) &&
    hasExactKeys(value, ['version', 'state']) &&
    value.version === SAVE_VERSION &&
    validateSaveState(value.state)
  )
}

export function parseSave(json: string): GameSaveData | null {
  if (json.length > MAX_SAVE_JSON_CHARS) return null
  try {
    const parsed: unknown = JSON.parse(json)
    return validateSave(parsed) ? parsed : null
  } catch (error) {
    if (error instanceof SyntaxError) return null
    throw error
  }
}

function saveData(state: PersistedSaveState): GameSaveData {
  return { version: SAVE_VERSION, state }
}

function persistedState(state: GameStore): PersistedSaveState {
  return {
    grade: state.grade,
    language: state.language,
    muted: state.muted,
    autoStart: state.autoStart,
    unlockedMaps: state.unlockedMaps,
    mapProgress: state.mapProgress,
    towerXp: state.towerXp,
    unlockedUpgrades: state.unlockedUpgrades,
    arcadeBest: state.arcadeBest,
  }
}

function mergePersistedState(
  persisted: unknown,
  current: GameStore,
): GameStore {
  const save = { version: SAVE_VERSION, state: persisted }
  if (!validateSave(save)) {
    return current
  }
  return { ...current, ...save.state }
}

function importSaveIntoStore(
  json: string,
  set: (state: PersistedSaveState) => void,
): SaveImportResult {
  const parsed = parseSave(json)
  if (!parsed) {
    return {
      success: false,
      error: 'Invalid or unsupported save data.',
    }
  }
  set(parsed.state)
  return { success: true }
}

function createStore(set: (partial: Partial<GameStore>) => void, get: () => GameStore) {
  return {
    ...createDefaultSaveState(),
    setGrade: (grade: Grade) => set({ grade }),
    setLanguage: (language: Language) => set({ language }),
    setMuted: (muted: boolean) => set({ muted }),
    setAutoStart: (autoStart: boolean) => set({ autoStart }),
    recordMapCompletion: (mapId: MapId, grade: Grade, medal: Medal) => {
      const current = get()
      if (!current.unlockedMaps.includes(mapId)) return
      const currentCompletion = current.mapProgress[mapId]?.[grade]
      const medalRank: Record<Medal, number> = { bronze: 1, silver: 2, gold: 3 }
      const bestMedal =
        currentCompletion && medalRank[currentCompletion.medal] > medalRank[medal]
          ? currentCompletion.medal
          : medal
      const mapProgress: PersistedSaveState['mapProgress'] = {
        ...current.mapProgress,
        [mapId]: {
          ...current.mapProgress[mapId],
          [grade]: { completed: true, medal: bestMedal },
        },
      }
      const orderedMaps = CAMPAIGN_MAPS
      const nextMap = orderedMaps.findIndex((entry) => entry.id === mapId) + 1
      const unlockedMaps = [...current.unlockedMaps]
      if (mapId === 'tutorial' && !unlockedMaps.includes('chapter1-01')) {
        unlockedMaps.push('chapter1-01')
      } else if (nextMap > 0 && nextMap < orderedMaps.length) {
        const nextId = orderedMaps[nextMap].id
        if (!unlockedMaps.includes(nextId)) unlockedMaps.push(nextId)
      }
      set({ mapProgress, unlockedMaps })
    },
    addTowerXp: (family: TowerFamilyId, amount: number) => {
      if (!Number.isSafeInteger(amount) || amount < 0) {
        throw new RangeError('XP amount must be a non-negative integer')
      }
      const currentXp = get().towerXp[family]
      const nextXp = currentXp + amount
      if (!Number.isSafeInteger(nextXp)) {
        throw new RangeError('XP balance exceeds the safe integer range')
      }
      set({ towerXp: { ...get().towerXp, [family]: nextXp } })
    },
    unlockUpgrade: (
      family: TowerFamilyId,
      stage: TowerStageId,
      tier: UpgradeTier,
    ) => {
      const stageDef = TOWER_STAGES[stage]
      if (stageDef.family !== family) return false
      const node = stageDef.upgrades[tier - 1]
      const current = get()
      if (current.unlockedUpgrades.includes(node.id) || current.towerXp[family] < node.xpCost) {
        return false
      }
      if (tier > 1 && !current.unlockedUpgrades.includes(`${stage}:${tier - 1}`)) {
        return false
      }
      set({
        towerXp: { ...current.towerXp, [family]: current.towerXp[family] - node.xpCost },
        unlockedUpgrades: [...current.unlockedUpgrades, node.id],
      })
      return true
    },
    setArcadeBest: (best: ArcadeBest) => {
      if (!isNonNegativeInteger(best.wave) || !isNonNegativeInteger(best.score)) {
        throw new RangeError('Arcade best values must be non-negative integers')
      }
      const current = get().arcadeBest
      if (best.wave > current.wave || (best.wave === current.wave && best.score > current.score)) {
        set({ arcadeBest: best })
      }
    },
    exportSave: () => JSON.stringify(saveData(persistedState(get()))),
    importSave: (json: string) =>
      importSaveIntoStore(json, (state) => set(state)),
    resetSave: () => set(createDefaultSaveState()),
  }
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => createStore(set, get),
    {
      name: GAME_STORE_STORAGE_KEY,
      version: SAVE_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        grade: state.grade,
        language: state.language,
        muted: state.muted,
        autoStart: state.autoStart,
        unlockedMaps: state.unlockedMaps,
        mapProgress: state.mapProgress,
        towerXp: state.towerXp,
        unlockedUpgrades: state.unlockedUpgrades,
        arcadeBest: state.arcadeBest,
      }),
      merge: (persistedState, currentState) =>
        mergePersistedState(persistedState, currentState),
    },
  ),
)

export function exportSave(): string {
  return useGameStore.getState().exportSave()
}

export function importSave(json: string): SaveImportResult {
  return useGameStore.getState().importSave(json)
}
