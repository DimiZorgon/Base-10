import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createMathOptions } from '../data/lessons'
import type {
  ArcadeDifficulty,
  CometGameStats,
  CustomGameConfig,
  FactoroidsMode,
  HighScoreEntry,
  Locale,
  PlayerProfile,
} from '../data/types'

export type NumpadVisibilityMode = 'auto' | 'always' | 'hidden'

const AVATAR_COLORS = ['#2563eb', '#16a34a', '#ea580c', '#9333ea', '#dc2626', '#ca8a04']

export function createDefaultProfile(name = 'Pilote 1', id = 'profile-default'): PlayerProfile {
  return {
    id,
    name,
    avatarColor: AVATAR_COLORS[0],
    createdAt: new Date().toISOString(),
    lessonStars: {},
    lessonBestScores: {},
    campaignCompletedStages: [],
    campaignCompletedChapters: [],
    factoroidsBest: {
      factors: 0,
      fractions: 0,
    },
  }
}

export const DEFAULT_CUSTOM_CONFIG: CustomGameConfig = {
  options: createMathOptions({
    allowAddition: true,
    allowSubtraction: true,
    allowMultiplication: false,
    allowDivision: false,
    minAddend: 1,
    maxAddend: 12,
    minSubtrahend: 1,
    maxSubtrahend: 12,
    totalQuestions: 25,
    bonusCometInterval: 10,
  }),
  speed: 1.0,
  maxComets: 8,
  useFeedback: true,
  allowSpeedup: true,
}

export interface PersistedSaveData {
  version: 1
  locale: Locale
  muted: boolean
  numpadMode: NumpadVisibilityMode
  adaptiveSpeedDefault: boolean
  activeProfileId: string
  profiles: PlayerProfile[]
  highScores: HighScoreEntry[]
  customConfig: CustomGameConfig
}

interface GameStoreState extends PersistedSaveData {
  setLocale: (locale: Locale) => void
  setMuted: (muted: boolean) => void
  setNumpadMode: (mode: NumpadVisibilityMode) => void
  setAdaptiveSpeedDefault: (enabled: boolean) => void

  createProfile: (name: string) => PlayerProfile
  selectProfile: (id: string) => void
  renameProfile: (id: string, name: string) => void
  deleteProfile: (id: string) => void

  recordLessonResult: (lessonId: string, stats: CometGameStats) => void
  recordCampaignStage: (chapterId: string, stageId: string, isFinalStage: boolean) => void
  recordArcadeScore: (
    difficulty: ArcadeDifficulty,
    playerName: string,
    score: number,
    wave: number,
    accuracy: number,
  ) => void
  recordFactoroidsScore: (mode: FactoroidsMode, score: number) => void
  updateCustomConfig: (next: CustomGameConfig) => void

  exportSaveJson: () => string
  importSaveJson: (raw: string) => boolean
  resetAllData: () => void
}

function initialPersistedState(): PersistedSaveData {
  const defaultProfile = createDefaultProfile()
  return {
    version: 1,
    locale: 'fr',
    muted: false,
    numpadMode: 'auto',
    adaptiveSpeedDefault: true,
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    highScores: [],
    customConfig: DEFAULT_CUSTOM_CONFIG,
  }
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val)
}

function isValidProfile(val: unknown): val is PlayerProfile {
  if (!isRecord(val)) return false
  return (
    typeof val.id === 'string' &&
    val.id.length > 0 &&
    typeof val.name === 'string' &&
    val.name.trim().length > 0 &&
    typeof val.avatarColor === 'string' &&
    isRecord(val.lessonStars) &&
    isRecord(val.lessonBestScores) &&
    Array.isArray(val.campaignCompletedStages) &&
    Array.isArray(val.campaignCompletedChapters) &&
    isRecord(val.factoroidsBest)
  )
}

export function validateSavePayload(parsed: unknown): parsed is PersistedSaveData {
  if (!isRecord(parsed)) return false
  if (parsed.version !== 1) return false
  if (parsed.locale !== 'fr' && parsed.locale !== 'en') return false
  if (typeof parsed.muted !== 'boolean') return false
  if (
    parsed.numpadMode !== 'auto' &&
    parsed.numpadMode !== 'always' &&
    parsed.numpadMode !== 'hidden'
  ) {
    return false
  }
  if (typeof parsed.adaptiveSpeedDefault !== 'boolean') return false
  if (!Array.isArray(parsed.profiles) || parsed.profiles.length === 0) return false
  if (!parsed.profiles.every(isValidProfile)) return false
  if (typeof parsed.activeProfileId !== 'string') return false
  if (!parsed.profiles.some((p) => p.id === parsed.activeProfileId)) return false
  if (!Array.isArray(parsed.highScores)) return false
  if (!isRecord(parsed.customConfig) || !isRecord(parsed.customConfig.options)) return false
  return true
}

export const useGameStore = create<GameStoreState>()(
  persist(
    (set, get) => ({
      ...initialPersistedState(),

      setLocale: (locale) => set({ locale }),
      setMuted: (muted) => set({ muted }),
      setNumpadMode: (numpadMode) => set({ numpadMode }),
      setAdaptiveSpeedDefault: (adaptiveSpeedDefault) => set({ adaptiveSpeedDefault }),

      createProfile: (rawName) => {
        const cleanName = rawName.trim().slice(0, 24) || `Pilote ${get().profiles.length + 1}`
        const id = `profile-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        const profile: PlayerProfile = {
          ...createDefaultProfile(cleanName, id),
          avatarColor: AVATAR_COLORS[get().profiles.length % AVATAR_COLORS.length],
        }
        set((state) => ({
          profiles: [...state.profiles, profile],
          activeProfileId: profile.id,
        }))
        return profile
      },

      selectProfile: (id) => {
        if (get().profiles.some((p) => p.id === id)) {
          set({ activeProfileId: id })
        }
      },

      renameProfile: (id, rawName) => {
        const cleanName = rawName.trim().slice(0, 24)
        if (!cleanName) return
        set((state) => ({
          profiles: state.profiles.map((p) => (p.id === id ? { ...p, name: cleanName } : p)),
        }))
      },

      deleteProfile: (id) => {
        const { profiles, activeProfileId } = get()
        if (profiles.length <= 1) return
        const remaining = profiles.filter((p) => p.id !== id)
        if (remaining.length === profiles.length) return
        const nextActive = activeProfileId === id ? remaining[0].id : activeProfileId
        set({ profiles: remaining, activeProfileId: nextActive })
      },

      recordLessonResult: (lessonId, stats) => {
        set((state) => ({
          profiles: state.profiles.map((profile) => {
            if (profile.id !== state.activeProfileId) return profile
            const prevStars = profile.lessonStars[lessonId] ?? 0
            const prevBest = profile.lessonBestScores[lessonId] ?? 0
            return {
              ...profile,
              lessonStars: {
                ...profile.lessonStars,
                [lessonId]: Math.max(prevStars, stats.starsEarned),
              },
              lessonBestScores: {
                ...profile.lessonBestScores,
                [lessonId]: Math.max(prevBest, stats.score),
              },
            }
          }),
        }))
      },

      recordCampaignStage: (chapterId, stageId, isFinalStage) => {
        set((state) => ({
          profiles: state.profiles.map((profile) => {
            if (profile.id !== state.activeProfileId) return profile
            const stages = profile.campaignCompletedStages.includes(stageId)
              ? profile.campaignCompletedStages
              : [...profile.campaignCompletedStages, stageId]
            const chapters =
              isFinalStage && !profile.campaignCompletedChapters.includes(chapterId)
                ? [...profile.campaignCompletedChapters, chapterId]
                : profile.campaignCompletedChapters
            return {
              ...profile,
              campaignCompletedStages: stages,
              campaignCompletedChapters: chapters,
            }
          }),
        }))
      },

      recordArcadeScore: (difficulty, playerName, score, wave, accuracy) => {
        const cleanName = playerName.trim().slice(0, 24) || 'Pilote'
        const entry: HighScoreEntry = {
          id: `hs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          difficulty,
          playerName: cleanName,
          score: Math.round(score),
          wave,
          accuracy,
          createdAt: new Date().toISOString(),
        }
        set((state) => {
          const sameDiff = [...state.highScores.filter((h) => h.difficulty === difficulty), entry]
            .sort((a, b) => b.score - a.score)
            .slice(0, 10)
          const others = state.highScores.filter((h) => h.difficulty !== difficulty)
          return { highScores: [...others, ...sameDiff] }
        })
      },

      recordFactoroidsScore: (mode, score) => {
        set((state) => ({
          profiles: state.profiles.map((profile) => {
            if (profile.id !== state.activeProfileId) return profile
            const currentBest = profile.factoroidsBest[mode] ?? 0
            if (score <= currentBest) return profile
            return {
              ...profile,
              factoroidsBest: {
                ...profile.factoroidsBest,
                [mode]: Math.round(score),
              },
            }
          }),
        }))
      },

      updateCustomConfig: (customConfig) => set({ customConfig }),

      exportSaveJson: () => {
        const s = get()
        const payload: PersistedSaveData = {
          version: 1,
          locale: s.locale,
          muted: s.muted,
          numpadMode: s.numpadMode,
          adaptiveSpeedDefault: s.adaptiveSpeedDefault,
          activeProfileId: s.activeProfileId,
          profiles: s.profiles,
          highScores: s.highScores,
          customConfig: s.customConfig,
        }
        return JSON.stringify(payload, null, 2)
      },

      importSaveJson: (raw) => {
        try {
          const parsed: unknown = JSON.parse(raw)
          if (!validateSavePayload(parsed)) return false
          set({
            version: 1,
            locale: parsed.locale,
            muted: parsed.muted,
            numpadMode: parsed.numpadMode,
            adaptiveSpeedDefault: parsed.adaptiveSpeedDefault,
            activeProfileId: parsed.activeProfileId,
            profiles: parsed.profiles,
            highScores: parsed.highScores,
            customConfig: parsed.customConfig,
          })
          return true
        } catch {
          return false
        }
      },

      resetAllData: () => set(initialPersistedState()),
    }),
    {
      name: 'base10-tuxmath-save-v1',
    },
  ),
)

export function getActiveProfile(state: Pick<GameStoreState, 'profiles' | 'activeProfileId'>): PlayerProfile {
  return (
    state.profiles.find((p) => p.id === state.activeProfileId) ??
    state.profiles[0] ??
    createDefaultProfile()
  )
}
