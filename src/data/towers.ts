import type {
  StageUpgradeNode,
  TowerFamily,
  TowerFamilyId,
  TowerOperator,
  TowerStageDefinition,
  TowerStageId,
  UpgradeTier,
} from './types'

type UpgradeDraft = Omit<StageUpgradeNode, 'id' | 'family' | 'stage' | 'tier'>

function createStageUpgrades(
  family: TowerFamilyId,
  stage: TowerStageId,
  drafts: readonly [UpgradeDraft, UpgradeDraft, UpgradeDraft],
): readonly [StageUpgradeNode, StageUpgradeNode, StageUpgradeNode] {
  const build = (draft: UpgradeDraft, tier: UpgradeTier): StageUpgradeNode => ({
    ...draft,
    id: `${stage}:${tier}`,
    family,
    stage,
    tier,
  })
  return [build(drafts[0], 1), build(drafts[1], 2), build(drafts[2], 3)]
}

export const TOWER_STAGES: Readonly<Record<TowerStageId, TowerStageDefinition>> = {
  add: {
    id: 'add',
    family: 'add',
    name: 'Tour Addition',
    operator: '+',
    color: '#16a34a',
    accentColor: '#bbf7d0',
    baseOps: ['+'],
    range: 150,
    cooldownMs: 1150,
    evolveCost: 0,
    nextStage: 'mul',
    upgrades: createStageUpgrades('add', 'add', [
      {
        name: 'Crayon affûté',
        description: 'Cadence de tir +18 % sur les additions.',
        coinCost: 45,
        xpCost: 0,
        rangeBonus: 8,
        cooldownMultiplier: 0.82,
      },
      {
        name: 'Longue règle',
        description: 'Portée +32 px pour couvrir les tables voisines.',
        coinCost: 70,
        xpCost: 15,
        rangeBonus: 32,
        cooldownMultiplier: 0.94,
      },
      {
        name: 'Double trait',
        description: 'Vise 2 billes à la fois et accélère encore la cadence.',
        coinCost: 115,
        xpCost: 35,
        rangeBonus: 12,
        cooldownMultiplier: 0.86,
        maxTargets: 2,
      },
    ]),
  },
  mul: {
    id: 'mul',
    family: 'add',
    name: 'Tour Multiplication',
    operator: '×',
    color: '#d97706',
    accentColor: '#fde68a',
    baseOps: ['×'],
    range: 162,
    cooldownMs: 1120,
    evolveCost: 130,
    nextStage: 'pow',
    upgrades: createStageUpgrades('add', 'mul', [
      {
        name: 'Tables rapides',
        description: 'Cadence +20 % sur les multiplications.',
        coinCost: 65,
        xpCost: 0,
        rangeBonus: 10,
        cooldownMultiplier: 0.8,
      },
      {
        name: 'Calcul hybride (+ & ×)',
        description: 'Maîtrise à la fois × et + avec portée accrue.',
        coinCost: 95,
        xpCost: 20,
        rangeBonus: 24,
        cooldownMultiplier: 0.94,
        extraOps: ['+'],
      },
      {
        name: 'Usine à produits',
        description: 'Cadence éclair et vise 2 billes simultanément.',
        coinCost: 150,
        xpCost: 45,
        rangeBonus: 16,
        cooldownMultiplier: 0.78,
        maxTargets: 2,
      },
    ]),
  },
  pow: {
    id: 'pow',
    family: 'add',
    name: 'Tour Puissance',
    operator: 'xⁿ',
    color: '#e11d48',
    accentColor: '#fecdd3',
    baseOps: ['^', '()'],
    range: 175,
    cooldownMs: 1220,
    evolveCost: 190,
    nextStage: null,
    upgrades: createStageUpgrades('add', 'pow', [
      {
        name: 'Arcs exposants',
        description: 'Cadence +20 % et portée +20 px sur ^ et ().',
        coinCost: 85,
        xpCost: 0,
        rangeBonus: 20,
        cooldownMultiplier: 0.8,
      },
      {
        name: 'Puissance hybride (×)',
        description: 'Maîtrise ^, () et × simultanément.',
        coinCost: 125,
        xpCost: 30,
        rangeBonus: 15,
        cooldownMultiplier: 0.92,
        extraOps: ['×'],
      },
      {
        name: 'Super-Exposant',
        description: 'Cadence maximale et tirs sur 2 cibles.',
        coinCost: 190,
        xpCost: 60,
        rangeBonus: 20,
        cooldownMultiplier: 0.76,
        maxTargets: 2,
      },
    ]),
  },
  sub: {
    id: 'sub',
    family: 'sub',
    name: 'Tour Soustraction',
    operator: '-',
    color: '#2563eb',
    accentColor: '#bfdbfe',
    baseOps: ['-'],
    range: 150,
    cooldownMs: 1240,
    evolveCost: 0,
    nextStage: 'div',
    upgrades: createStageUpgrades('sub', 'sub', [
      {
        name: 'Stylo précis',
        description: 'Portée +30 px et cadence améliorée.',
        coinCost: 45,
        xpCost: 0,
        rangeBonus: 30,
        cooldownMultiplier: 0.9,
      },
      {
        name: 'Encre ralentie',
        description: 'Ralentit les billes touchées pendant 2,6 s.',
        coinCost: 70,
        xpCost: 15,
        rangeBonus: 8,
        cooldownMultiplier: 0.92,
        slowsEnemies: true,
      },
      {
        name: 'Double plume',
        description: 'Frappe 2 cibles à la fois et accélère le tir.',
        coinCost: 115,
        xpCost: 35,
        rangeBonus: 12,
        cooldownMultiplier: 0.84,
        maxTargets: 2,
      },
    ]),
  },
  div: {
    id: 'div',
    family: 'sub',
    name: 'Tour Division',
    operator: '÷',
    color: '#0891b2',
    accentColor: '#a5f3fc',
    baseOps: ['÷'],
    range: 162,
    cooldownMs: 1180,
    evolveCost: 135,
    nextStage: 'sqrt',
    upgrades: createStageUpgrades('sub', 'div', [
      {
        name: 'Partage rapide',
        description: 'Cadence +18 % et portée +22 px sur les divisions.',
        coinCost: 65,
        xpCost: 0,
        rangeBonus: 22,
        cooldownMultiplier: 0.82,
      },
      {
        name: 'Anti-diviseur hybride (- & ÷)',
        description: 'Maîtrise ÷ et -, ralentit et empêche la scission.',
        coinCost: 95,
        xpCost: 20,
        rangeBonus: 14,
        cooldownMultiplier: 0.94,
        extraOps: ['-'],
        slowsEnemies: true,
        neutralizesSplitters: true,
      },
      {
        name: 'Maître des quotients',
        description: 'Cadence très rapide sur 2 cibles simultanées.',
        coinCost: 155,
        xpCost: 45,
        rangeBonus: 16,
        cooldownMultiplier: 0.78,
        maxTargets: 2,
      },
    ]),
  },
  sqrt: {
    id: 'sqrt',
    family: 'sub',
    name: 'Tour Racine',
    operator: '√',
    color: '#7c3aed',
    accentColor: '#ddd6fe',
    baseOps: ['√', '()'],
    range: 175,
    cooldownMs: 1260,
    evolveCost: 195,
    nextStage: null,
    upgrades: createStageUpgrades('sub', 'sqrt', [
      {
        name: 'Onde radicale',
        description: 'Portée +25 px, ralentit les cibles et bloque la scission.',
        coinCost: 85,
        xpCost: 0,
        rangeBonus: 25,
        cooldownMultiplier: 0.86,
        slowsEnemies: true,
        neutralizesSplitters: true,
      },
      {
        name: 'Extraction hybride (÷)',
        description: 'Maîtrise √, () et ÷ simultanément.',
        coinCost: 125,
        xpCost: 30,
        rangeBonus: 14,
        cooldownMultiplier: 0.92,
        extraOps: ['÷'],
      },
      {
        name: 'Radical suprême',
        description: 'Cadence éclair et frappe 2 cibles à la fois.',
        coinCost: 190,
        xpCost: 60,
        rangeBonus: 20,
        cooldownMultiplier: 0.76,
        maxTargets: 2,
      },
    ]),
  },
  eq: {
    id: 'eq',
    family: 'eq',
    name: 'Tour Égalité',
    operator: '=',
    color: '#ca8a04',
    accentColor: '#fef08a',
    baseOps: ['='],
    range: 132,
    cooldownMs: 1480,
    evolveCost: 0,
    nextStage: 'eq_master',
    upgrades: createStageUpgrades('eq', 'eq', [
      {
        name: 'Tampon neuf',
        description: 'Valide +20 % plus vite et rapporte +20 % de crayons.',
        coinCost: 110,
        xpCost: 0,
        rangeBonus: 8,
        cooldownMultiplier: 0.8,
        coinBonusMultiplier: 1.2,
      },
      {
        name: 'Grand compas',
        description: 'Portée +36 px pour couvrir toute la classe.',
        coinCost: 150,
        xpCost: 20,
        rangeBonus: 36,
        cooldownMultiplier: 0.94,
      },
      {
        name: 'Double tampon',
        description: 'Valide jusqu’à 2 billes prêtes à la fois.',
        coinCost: 210,
        xpCost: 40,
        rangeBonus: 10,
        cooldownMultiplier: 0.9,
        maxTargets: 2,
      },
    ]),
  },
  eq_master: {
    id: 'eq_master',
    family: 'eq',
    name: 'Tour Théorème',
    operator: '≡',
    color: '#b45309',
    accentColor: '#fed7aa',
    baseOps: ['='],
    range: 158,
    cooldownMs: 1160,
    evolveCost: 280,
    nextStage: null,
    upgrades: createStageUpgrades('eq', 'eq_master', [
      {
        name: 'Banque de craie',
        description: '+50 % crayons, XP ×2 et multi-validation à l’écran.',
        coinCost: 150,
        xpCost: 0,
        rangeBonus: 12,
        cooldownMultiplier: 0.9,
        coinBonusMultiplier: 1.5,
        xpMultiplier: 2,
        multiValidate: true,
      },
      {
        name: 'Urgence calculée',
        description: 'Valide aussi les expressions simples à 2 termes.',
        coinCost: 220,
        xpCost: 35,
        rangeBonus: 18,
        cooldownMultiplier: 0.88,
        emergencyTwoTerms: true,
      },
      {
        name: 'Théorème ultime',
        description: 'Cadence éclair et double validation simultanée.',
        coinCost: 290,
        xpCost: 65,
        rangeBonus: 20,
        cooldownMultiplier: 0.72,
        maxTargets: 2,
      },
    ]),
  },
}

export const TOWER_FAMILIES: Readonly<Record<TowerFamilyId, TowerFamily>> = {
  add: {
    id: 'add',
    name: 'Tour Addition',
    operator: '+',
    color: '#16a34a',
    cost: 90,
    range: 150,
    cooldownMs: 1150,
    baseStage: 'add',
    stages: ['add', 'mul', 'pow'],
  },
  sub: {
    id: 'sub',
    name: 'Tour Soustraction',
    operator: '-',
    color: '#2563eb',
    cost: 100,
    range: 150,
    cooldownMs: 1240,
    baseStage: 'sub',
    stages: ['sub', 'div', 'sqrt'],
  },
  eq: {
    id: 'eq',
    name: 'Tour Égalité',
    operator: '=',
    color: '#ca8a04',
    cost: 340,
    range: 132,
    cooldownMs: 1480,
    baseStage: 'eq',
    stages: ['eq', 'eq_master'],
  },
}

export const TOWER_UPGRADE_NODES: readonly StageUpgradeNode[] = (
  Object.values(TOWER_STAGES) as TowerStageDefinition[]
).flatMap((stage) => [...stage.upgrades])

export const TOWER_STAGE_TRANSLATIONS_EN: Readonly<
  Record<TowerStageId, { readonly name: string }>
> = {
  add: { name: 'Addition Tower' },
  mul: { name: 'Multiplication Tower' },
  pow: { name: 'Power Tower' },
  sub: { name: 'Subtraction Tower' },
  div: { name: 'Division Tower' },
  sqrt: { name: 'Square Root Tower' },
  eq: { name: 'Equality Tower' },
  eq_master: { name: 'Theorem Tower' },
}

export const TOWER_UPGRADE_TRANSLATIONS_EN: Readonly<
  Record<StageUpgradeNode['id'], { readonly name: string; readonly description: string }>
> = {
  'add:1': { name: 'Sharp pencil', description: '+18% fire rate on additions.' },
  'add:2': { name: 'Long ruler', description: '+32 px range across nearby desks.' },
  'add:3': { name: 'Double stroke', description: 'Targets 2 enemies at once and fires faster.' },
  'mul:1': { name: 'Quick tables', description: '+20% fire rate on multiplications.' },
  'mul:2': { name: 'Hybrid math (+ & ×)', description: 'Handles both × and + with extra range.' },
  'mul:3': { name: 'Product factory', description: 'Lightning fire rate across 2 targets.' },
  'pow:1': { name: 'Exponent arcs', description: '+20% fire rate and +20 px range on ^ and ().' },
  'pow:2': { name: 'Hybrid power (×)', description: 'Handles ^, () and × simultaneously.' },
  'pow:3': { name: 'Super exponent', description: 'Maximum fire rate across 2 targets.' },
  'sub:1': { name: 'Precise pen', description: '+30 px range and faster shots.' },
  'sub:2': { name: 'Slowing ink', description: 'Slows hit enemies for 2.6 s.' },
  'sub:3': { name: 'Twin nib', description: 'Hits 2 targets at once with faster reload.' },
  'div:1': { name: 'Fast sharing', description: '+18% fire rate and +22 px range on divisions.' },
  'div:2': { name: 'Hybrid splitter counter (- & ÷)', description: 'Uses ÷ and -, slows enemies and prevents splitting.' },
  'div:3': { name: 'Quotient master', description: 'Fast fire rate across 2 targets.' },
  'sqrt:1': { name: 'Radical wave', description: '+25 px range, slows enemies and stops splitting.' },
  'sqrt:2': { name: 'Hybrid root (÷)', description: 'Handles √, () and ÷ simultaneously.' },
  'sqrt:3': { name: 'Supreme radical', description: 'Lightning fire rate across 2 targets.' },
  'eq:1': { name: 'Fresh stamp', description: '20% faster validation and +20% pencils.' },
  'eq:2': { name: 'Large compass', description: '+36 px range to cover the classroom.' },
  'eq:3': { name: 'Double stamp', description: 'Validates up to 2 ready enemies at once.' },
  'eq_master:1': { name: 'Chalk bank', description: '+50% pencils, 2x XP and screen-wide matching validation.' },
  'eq_master:2': { name: 'Calculated emergency', description: 'Also solves 2-term expressions automatically.' },
  'eq_master:3': { name: 'Ultimate theorem', description: 'Lightning cadence and dual validation.' },
}

export function getStageUpgradeNode(
  stage: TowerStageId,
  tier: UpgradeTier,
): StageUpgradeNode {
  return TOWER_STAGES[stage].upgrades[tier - 1]
}

export interface ComputedTowerStats {
  readonly range: number
  readonly cooldownMs: number
  readonly allowedOps: readonly TowerOperator[]
  readonly maxTargets: number
  readonly reductionsPerHit: number
  readonly slowsEnemies: boolean
  readonly neutralizesSplitters: boolean
  readonly coinBonusMultiplier: number
  readonly xpMultiplier: number
  readonly multiValidate: boolean
  readonly emergencyTwoTerms: boolean
}

export function computeTowerStats(
  stageId: TowerStageId,
  stageTier: 0 | 1 | 2 | 3,
): ComputedTowerStats {
  const stage = TOWER_STAGES[stageId]
  let range = stage.range
  let cooldownMs = stage.cooldownMs
  const ops = new Set<TowerOperator>(stage.baseOps)
  let maxTargets = 1
  let slowsEnemies = false
  let neutralizesSplitters = false
  let coinBonusMultiplier = 1
  let xpMultiplier = 1
  let multiValidate = false
  let emergencyTwoTerms = false

  for (let index = 0; index < stageTier; index += 1) {
    const node = stage.upgrades[index]
    range += node.rangeBonus
    cooldownMs = Math.max(280, Math.round(cooldownMs * node.cooldownMultiplier))
    if (node.extraOps) {
      for (const op of node.extraOps) ops.add(op)
    }
    if (node.maxTargets) maxTargets = Math.max(maxTargets, node.maxTargets)
    if (node.slowsEnemies) slowsEnemies = true
    if (node.neutralizesSplitters) neutralizesSplitters = true
    if (node.coinBonusMultiplier) {
      coinBonusMultiplier = Math.max(coinBonusMultiplier, node.coinBonusMultiplier)
    }
    if (node.xpMultiplier) xpMultiplier = Math.max(xpMultiplier, node.xpMultiplier)
    if (node.multiValidate) multiValidate = true
    if (node.emergencyTwoTerms) emergencyTwoTerms = true
  }

  return {
    range,
    cooldownMs,
    allowedOps: [...ops],
    maxTargets,
    reductionsPerHit: 1,
    slowsEnemies,
    neutralizesSplitters,
    coinBonusMultiplier,
    xpMultiplier,
    multiValidate,
    emergencyTwoTerms,
  }
}
