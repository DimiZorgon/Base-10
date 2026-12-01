export type Locale = 'fr' | 'en'

export type MathOperation = 'typing' | 'add' | 'sub' | 'mul' | 'div' | 'order'

export type QuestionFormat = 'answerLast' | 'answerMiddle' | 'answerFirst'

export interface MathOptions {
  allowTyping: boolean
  allowAddition: boolean
  allowSubtraction: boolean
  allowMultiplication: boolean
  allowDivision: boolean
  allowNegatives: boolean
  allowOrderOfOps: boolean
  formats: QuestionFormat[]
  minAddend: number
  maxAddend: number
  minSubtrahend: number
  maxSubtrahend: number
  minMultiplier: number
  maxMultiplier: number
  minDivisor: number
  maxDivisor: number
  minQuotient: number
  maxQuotient: number
  minTyping: number
  maxTyping: number
  totalQuestions: number | null // null = infinite
  avgQuestionsPerList: number
  fractionOfWrongToRepeat: number
  bonusCometInterval: number
}

export interface MathQuestion {
  id: string
  prompt: string
  answer: number
  operation: MathOperation
  format: QuestionFormat
  isBonus: boolean
}

export type LessonCategory =
  | 'typing'
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'negatives'
  | 'missing'
  | 'commando'

export interface LocalizedText {
  fr: string
  en: string
}

export interface LessonDef {
  id: string
  index: number
  category: LessonCategory
  title: LocalizedText
  description: LocalizedText
  options: MathOptions
  speed: number
  maxComets: number
  allowSpeedup: boolean
  useFeedback: boolean
}

export type ArcadeDifficulty = 'cadet' | 'scout' | 'ranger' | 'ace' | 'commando'

export interface ArcadePreset {
  id: ArcadeDifficulty
  title: LocalizedText
  subtitle: LocalizedText
  badgeColor: string
  accentBg: string
  options: MathOptions
  speed: number
  speedupFactor: number
  maxSpeed: number
  maxComets: number
  extraCometsPerWave: number
  useFeedback: boolean
}

export interface CampaignStage {
  id: string
  title: LocalizedText
  missionBrief: LocalizedText
  options: MathOptions
  speed: number
  maxComets: number
  useFeedback: boolean
}

export interface CampaignChapter {
  id: string
  chapterNumber: number
  title: LocalizedText
  intro: LocalizedText
  victoryText: LocalizedText
  accentColor: string
  stages: CampaignStage[]
}

export interface CustomGameConfig {
  options: MathOptions
  speed: number
  maxComets: number
  useFeedback: boolean
  allowSpeedup: boolean
}

export type FactoroidsMode = 'factors' | 'fractions'

export type MultiplayerMode = 'scoreSweep' | 'elimination'

export interface MultiplayerConfig {
  mode: MultiplayerMode
  difficulty: ArcadeDifficulty
  rounds: number
  players: string[]
}

export interface CometGameStats {
  score: number
  wave: number
  questionsAnswered: number
  correctAnswers: number
  wrongAnswers: number
  bestCombo: number
  multiKills: number
  basesRemaining: number
  accuracy: number
  won: boolean
  starsEarned: number
}

export interface FactoroidsStats {
  mode: FactoroidsMode
  score: number
  wave: number
  asteroidsDestroyed: number
  shotsFired: number
  shotsHit: number
  bestCombo: number
  accuracy: number
}

export interface HighScoreEntry {
  id: string
  difficulty: ArcadeDifficulty
  playerName: string
  score: number
  wave: number
  accuracy: number
  createdAt: string
}

export interface PlayerProfile {
  id: string
  name: string
  avatarColor: string
  createdAt: string
  lessonStars: Record<string, number> // 0..3
  lessonBestScores: Record<string, number>
  campaignCompletedStages: string[] // stageIds
  campaignCompletedChapters: string[] // chapterIds
  factoroidsBest: Record<FactoroidsMode, number>
}

export type CometSessionConfig =
  | {
      kind: 'academy'
      lesson: LessonDef
    }
  | {
      kind: 'arcade'
      preset: ArcadePreset
    }
  | {
      kind: 'campaign'
      chapterIndex: number
      stageIndex: number
      chapter: CampaignChapter
      stage: CampaignStage
    }
  | {
      kind: 'custom'
      custom: CustomGameConfig
    }
  | {
      kind: 'multiplayer'
      multiplayer: MultiplayerConfig
      preset: ArcadePreset
      currentRound: number
      currentPlayerIndex: number
      activePlayers: string[]
      scores: Record<string, number>
      eliminated: string[]
    }

export type ScreenRoute =
  | { name: 'menu' }
  | { name: 'academy' }
  | { name: 'arcade' }
  | { name: 'campaign' }
  | { name: 'custom' }
  | { name: 'multiplayerSetup' }
  | { name: 'multiplayerHandoff'; session: CometSessionConfig }
  | { name: 'multiplayerPodium'; results: { playerName: string; score: number; eliminated: boolean }[]; mode: MultiplayerMode }
  | { name: 'cometGame'; session: CometSessionConfig }
  | { name: 'factoroids'; mode?: FactoroidsMode }
