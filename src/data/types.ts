export const GRADES = ['primaire', 'college', 'lycee'] as const
export type Grade = (typeof GRADES)[number]

export const LANGUAGES = ['fr', 'en'] as const
export type Language = (typeof LANGUAGES)[number]

export const TOWER_FAMILY_IDS = ['add', 'sub', 'eq'] as const
export type TowerFamilyId = (typeof TOWER_FAMILY_IDS)[number]
export const TOWER_OPERATORS = ['+', '-', '=', '×', '÷', '^', '√', '()'] as const
export type TowerOperator = (typeof TOWER_OPERATORS)[number]
export type UpgradePathId = 'A' | 'B' | 'C'

export const MAP_IDS = [
  'tutorial',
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
] as const
export type MapId = (typeof MAP_IDS)[number]
export type MapThemeId =
  | 'tutorial-paper'
  | 'seyes-notebook'
  | 'chalkboard'
  | 'school-desk'
  | 'classroom'
  | 'playground'
  | 'cafeteria-tiles'
  | 'library-shelves'
  | 'science-lab'
  | 'gymnasium-court'
  | 'exam-paper'

export interface UpgradeNode {
  readonly id: `${TowerFamilyId}:${UpgradePathId}:${1 | 2 | 3 | 4 | 5}`
  readonly family: TowerFamilyId
  readonly path: UpgradePathId
  readonly tier: 1 | 2 | 3 | 4 | 5
  readonly name: string
  readonly description: string
  readonly xpCost: number
  readonly operatorsUnlocked: readonly TowerOperator[]
  readonly unlocksParentheses: boolean
}

export interface TowerFamily {
  readonly id: TowerFamilyId
  readonly name: string
  readonly operator: '+' | '-' | '='
  readonly color: string
  readonly cost: number
  readonly range: number
  readonly cooldownMs: number
  readonly upgrades: readonly [
    readonly [UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode],
    readonly [UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode],
    readonly [UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode, UpgradeNode],
  ]
}

export type EnemyArchetypeId = 'normal' | 'fast' | 'tank' | 'splitter' | 'boss'
export interface EnemyArchetype {
  readonly id: EnemyArchetypeId
  readonly name: string
  readonly description: string
  readonly speedMultiplier: number
  readonly minTerms: number
  readonly maxTerms: number
  readonly color: string
  readonly splitsOnElimination: boolean
  readonly summonsMinions: boolean
}

export interface Point {
  readonly x: number
  readonly y: number
}
export interface MapObstacle {
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
}
export interface GameMap {
  readonly id: MapId
  readonly chapter: 'tutorial' | 'chapter1'
  readonly order: number
  readonly width: 1000
  readonly height: 600
  readonly name: string
  readonly description: string
  readonly themeId: MapThemeId
  readonly paths: readonly (readonly Point[])[]
  readonly obstacles: readonly MapObstacle[]
}

export interface WaveSpawn {
  readonly archetype: EnemyArchetypeId
  readonly count: number
  readonly intervalMs: number
  readonly startDelayMs: number
  readonly minTerms: number
  readonly maxTerms: number
}
export interface WaveDefinition {
  readonly number: number
  readonly spawns: readonly WaveSpawn[]
}
export interface ArcadeWaveDefinition extends WaveDefinition {
  readonly grade: Grade
  readonly difficulty: number
}

export type UiDictionary = Readonly<{
  appTitle: string
  tagline: string
  menuPlay: string
  menuCampaign: string
  menuTutorial: string
  menuArcade: string
  menuSandbox: string
  menuUpgrades: string
  menuSettings: string
  grade: string
  gradePrimary: string
  gradeMiddle: string
  gradeHigh: string
  language: string
  french: string
  english: string
  audio: string
  audioOn: string
  audioOff: string
  back: string
  close: string
  confirm: string
  cancel: string
  continue: string
  start: string
  restart: string
  next: string
  pause: string
  resume: string
  lives: string
  pencils: string
  wave: string
  score: string
  combo: string
  speed: string
  targetingFirst: string
  targetingLast: string
  targetingStrong: string
  towerAddition: string
  towerSubtraction: string
  towerEquality: string
  upgrade: string
  upgradePathA: string
  upgradePathB: string
  upgradePathC: string
  locked: string
  unlocked: string
  maxLevel: string
  insufficientXp: string
  insufficientFunds: string
  enemyNormal: string
  enemyFast: string
  enemyTank: string
  enemySplitter: string
  enemyBoss: string
  mapTutorial: string
  mapSeyes: string
  mapChalkboard: string
  mapDesk: string
  mapClassroom: string
  mapPlayground: string
  mapCafeteria: string
  mapLibrary: string
  mapLaboratory: string
  mapGymnasium: string
  mapExamRoom: string
  mapLocked: string
  campaign: string
  arcade: string
  sandbox: string
  settings: string
  saveExport: string
  saveImport: string
  saveReset: string
  saveResetConfirm: string
  saveImportSuccess: string
  saveImportError: string
  saveInvalid: string
  medalNone: string
  medalBronze: string
  medalSilver: string
  medalGold: string
  victory: string
  defeat: string
  gameOver: string
  manualSolves: string
  towerSolves: string
  accuracy: string
  bestCombo: string
  towerMvp: string
  experience: string
  spawnEnemy: string
  enemyType: string
  termCount: string
  minimum: string
  maximum: string
  operationSet: string
  spacing: string
  infiniteLives: string
  infinitePencils: string
  blizzard: string
  simplify: string
  health: string
  currency: string
  buy: string
  sell: string
  range: string
  fireRate: string
  placeTower: string
  invalidPlacement: string
  enterAnswer: string
  submitAnswer: string
  correctAnswer: string
  wrongAnswer: string
  negativeSign: string
  fraction: string
  deleteLastCharacter: string
  selectMap: string
  difficulty: string
  campaignProgress: string
  tutorialPrompt: string
  normalSpeed: string
  doubleSpeed: string
  selectTower: string
  cost: string
  bestWave: string
  bestScore: string
  xpGained: string
  exportSuccess: string
  importInstructions: string
  boardKeyboardHelp: string
}>
