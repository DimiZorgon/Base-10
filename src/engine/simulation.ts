import {
  countTerms,
  evaluateAst,
  getReducibleNodes,
  reduceOneStep,
  type AllowedOp,
  type ExprNode,
} from './ast'
import { generateExpression } from './generator'
import { parseRational, equals } from './rational'
import { TOWER_FAMILIES } from '../data/towers'
import { MAPS_BY_ID } from '../data/maps'
import { ENEMY_ARCHETYPES } from '../data/enemies'
import type {
  EnemyArchetypeId,
  GameMap,
  Grade,
  MapId,
  Point,
  TowerFamilyId,
  TowerOperator,
  UpgradePathId,
  WaveDefinition,
} from '../data'

/** Converts catalogue display glyphs to AST operation identifiers. */
export function towerOperatorToAstOperation(operator: TowerOperator): AllowedOp | null {
  switch (operator) {
    case '×': return '*'
    case '÷': return '/'
    case '√': return 'sqrt'
    case '^': return '^'
    case '()': return '()'
    case '+':
    case '-':
      return operator
    case '=':
      return null
  }
}

export type TargetMode = 'first' | 'last' | 'strong'
export type SimulationSpeed = 1 | 2
export type SimulationPhase = 'ready' | 'running' | 'paused' | 'won' | 'lost'

/** A simulation is immutable: every action returns a complete new GameState. */
export interface SimulationOptions {
  readonly grade?: Grade
  readonly mapId?: MapId
  readonly map?: GameMap
  readonly sandbox?: boolean
  readonly unlockedUpgrades?: readonly string[]
  readonly startingLives?: number
  readonly startingCoins?: number
  readonly seed?: number
  readonly maxWaves?: number
}

export interface TowerInstance {
  readonly id: number
  readonly family: TowerFamilyId
  readonly position: Point
  readonly targeting: TargetMode
  readonly range: number
  readonly cooldownMs: number
  readonly cooldownRemainingMs: number
  readonly allowedOps: readonly AllowedOp[]
  readonly reductions: number
  readonly kills: number
  readonly xpEarned: number
  readonly upgradeTiers: Readonly<Record<UpgradePathId, number>>
}

export interface EnemyInstance {
  readonly id: number
  readonly archetype: EnemyArchetypeId
  readonly ast: ExprNode
  readonly progress: number
  readonly position: Point
  readonly pathIndex: number
  readonly speedMultiplier: number
  readonly frozenRemainingMs: number
  readonly summonRemainingMs: number
  readonly splitHandled?: boolean
  readonly minion?: boolean
}

export interface ProjectileInstance {
  readonly id: number
  readonly towerId: number
  readonly targetId: number
  readonly position: Point
  readonly speed: number
  readonly impactReduced: boolean
}

export interface EffectInstance {
  readonly id: number
  readonly kind: 'impact' | 'onomatopoeia' | 'blizzard' | 'simplify' | 'error'
  readonly text?: string
  readonly position: Point
  readonly remainingMs: number
}

export interface SimulationStats {
  manualKills: number
  towerKills: number
  manualAttempts: number
  manualErrors: number
  combo: number
  bestCombo: number
  totalResolved: number
  towerXp: Record<TowerFamilyId, number>
  towerMvpId: number | null
}

export interface FinishStats extends SimulationStats {
  victory: boolean
  waveReached: number
  accuracy: number
  xpEarned: Record<TowerFamilyId, number>
}

export interface GameState {
  readonly grade: Grade
  readonly map: GameMap
  readonly sandbox: boolean
  readonly unlockedUpgrades: readonly string[]
  readonly phase: SimulationPhase
  readonly lives: number
  readonly coins: number
  readonly wave: number
  readonly maxWaves: number
  readonly speed: SimulationSpeed
  readonly paused: boolean
  readonly enemies: readonly EnemyInstance[]
  readonly scheduledSpawns: readonly ScheduledEnemySpawn[]
  readonly towers: readonly TowerInstance[]
  readonly projectiles: readonly ProjectileInstance[]
  readonly effects: readonly EffectInstance[]
  readonly blizzardRemainingMs: number
  readonly blizzardCooldownRemainingMs: number
  readonly simplifyCooldownRemainingMs: number
  readonly stats: SimulationStats
  readonly finish: FinishStats | null
  readonly lastPlacementValid: boolean
  readonly lastPlacementReason: string | null
  readonly elapsedMs: number
  readonly seed: number
}

export interface ScheduledEnemySpawn {
  readonly archetype: EnemyArchetypeId
  readonly remainingMs: number
  readonly waveNumber: number
  readonly minTerms: number
  readonly maxTerms: number
  readonly pathIndex: number
  readonly seedOffset: number
}

export interface SpawnEnemyOptions {
  readonly archetype?: EnemyArchetypeId
  readonly ast?: ExprNode
  readonly progress?: number
  readonly positionOverride?: Point
  readonly pathIndex?: number
  readonly minTerms?: number
  readonly maxTerms?: number
  readonly waveNumber?: number
  readonly minion?: boolean
  readonly splitHandled?: boolean
  readonly seedOffset?: number
}

export interface SpawnGroupOptions extends SpawnEnemyOptions {
  readonly count: number
  readonly intervalMs?: number
  readonly startDelayMs?: number
}

let nextId = 1
function id(): number { return nextId++ }
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function seededExpression(
  grade: Grade,
  archetype: EnemyArchetypeId,
  wave: number,
  seed: number,
  minTerms?: number,
  maxTerms?: number,
): ExprNode {
  return generateExpression({
    grade,
    enemyClass: archetype,
    waveNumber: wave,
    minTerms,
    maxTerms,
    seed,
  })
}

function interpolatePath(path: readonly Point[], progress: number): Point {
  if (path.length === 0) return { x: 0, y: 0 }
  if (path.length === 1) return path[0]
  const lengths: number[] = []
  let total = 0
  for (let i = 1; i < path.length; i++) {
    const dx = path[i].x - path[i - 1].x
    const dy = path[i].y - path[i - 1].y
    const length = Math.sqrt(dx * dx + dy * dy)
    lengths.push(length)
    total += length
  }
  let distance = clamp(progress, 0, 1) * total
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i]) {
      const a = path[i]
      const b = path[i + 1]
      const t = lengths[i] === 0 ? 0 : distance / lengths[i]
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }
    }
    distance -= lengths[i]
  }
  return path[path.length - 1]
}

/** Creates deterministic initial game state. */
export function createSimulation(options: SimulationOptions = {}): GameState {
  const map = options.map ?? MAPS_BY_ID[options.mapId ?? 'tutorial']
  const startingLives = options.startingLives ?? (options.sandbox ? Number.POSITIVE_INFINITY : 100)
  const startingCoins = options.startingCoins ?? (options.sandbox ? Number.POSITIVE_INFINITY : 250)
  return {
    grade: options.grade ?? 'primaire',
    map,
    sandbox: options.sandbox ?? false,
    unlockedUpgrades: options.unlockedUpgrades ?? Object.values(TOWER_FAMILIES)
      .flatMap((tower) => tower.upgrades.flatMap((path) => path.filter((node) => node.tier === 1)))
      .map((node) => node.id),
    phase: 'ready',
    lives: startingLives,
    coins: startingCoins,
    wave: 0,
    maxWaves: options.maxWaves ?? (options.sandbox ? Number.POSITIVE_INFINITY : 10),
    speed: 1,
    paused: false,
    enemies: [],
    scheduledSpawns: [],
    towers: [],
    projectiles: [],
    effects: [],
    blizzardRemainingMs: 0,
    blizzardCooldownRemainingMs: 0,
    simplifyCooldownRemainingMs: 0,
    stats: {
      manualKills: 0,
      towerKills: 0,
      manualAttempts: 0,
      manualErrors: 0,
      combo: 0,
      bestCombo: 0,
      totalResolved: 0,
      towerXp: { add: 0, sub: 0, eq: 0 },
      towerMvpId: null,
    },
    finish: null,
    lastPlacementValid: true,
    lastPlacementReason: null,
    elapsedMs: 0,
    seed: options.seed ?? 0,
  }
}
export const createGameState = createSimulation

function inObstacle(point: Point, map: GameMap): boolean {
  if (map.obstacles.some((obstacle) =>
    point.x >= obstacle.x && point.x <= obstacle.x + obstacle.width &&
    point.y >= obstacle.y && point.y <= obstacle.y + obstacle.height)) return true
  return map.paths.some((path) => {
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1]
      const b = path[i]
      const lengthSquared = (b.x - a.x) ** 2 + (b.y - a.y) ** 2
      const t = lengthSquared === 0 ? 0 : clamp(((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) / lengthSquared, 0, 1)
      const x = a.x + t * (b.x - a.x)
      const y = a.y + t * (b.y - a.y)
      if (Math.hypot(point.x - x, point.y - y) <= 28) return true
    }
    return false
  })
}

/** Place a tower outside all paths and map obstacles. */
export function getTowerPlacementError(
  state: GameState,
  family: TowerFamilyId,
  position: Point,
): string | null {
  const definition = TOWER_FAMILIES[family]
  if (!definition) return 'unknown tower family'
  if (
    !Number.isFinite(position.x) ||
    !Number.isFinite(position.y) ||
    position.x < 0 ||
    position.y < 0 ||
    position.x > state.map.width ||
    position.y > state.map.height
  ) {
    return 'outside map'
  }
  if (inObstacle(position, state.map)) return 'obstacle or path'
  if (!state.sandbox && state.coins < definition.cost) return 'insufficient coins'
  return null
}

export function placeTower(
  state: GameState,
  family: TowerFamilyId,
  position: Point,
): GameState {
  const placementError = getTowerPlacementError(state, family, position)
  if (placementError) {
    return { ...state, lastPlacementValid: false, lastPlacementReason: placementError }
  }
  const definition = TOWER_FAMILIES[family]
  const baseOps: readonly AllowedOp[] =
    family === 'add' ? ['+'] :
    family === 'sub' ? ['-'] : []
  const allowedOps = family === 'eq' ? ([] as readonly AllowedOp[]) : baseOps
  const tower: TowerInstance = {
    id: id(),
    family,
    position,
    targeting: 'first',
    range: definition.range,
    cooldownMs: definition.cooldownMs,
    cooldownRemainingMs: 0,
    allowedOps,
    reductions: 0,
    kills: 0,
    xpEarned: 0,
    upgradeTiers: { A: 0, B: 0, C: 0 },
  }
  return {
    ...state,
    coins: state.sandbox ? state.coins : state.coins - definition.cost,
    towers: [...state.towers, tower],
    lastPlacementValid: true,
    lastPlacementReason: null,
  }
}

export function setTowerTargeting(state: GameState, towerId: number, targeting: TargetMode): GameState {
  return { ...state, towers: state.towers.map((tower) => tower.id === towerId ? { ...tower, targeting } : tower) }
}
export const setTargeting = setTowerTargeting

export function sellTower(state: GameState, towerId: number): GameState {
  const tower = state.towers.find((entry) => entry.id === towerId)
  if (!tower) return state
  const refund = Math.floor((TOWER_FAMILIES[tower.family].cost * 7) / 10)
  return {
    ...state,
    coins: state.sandbox ? state.coins : state.coins + refund,
    towers: state.towers.filter((entry) => entry.id !== towerId),
    projectiles: state.projectiles.filter((projectile) => projectile.towerId !== towerId),
  }
}

export function getTowerUpgradeCost(family: TowerFamilyId, tier: number): number {
  const tierCosts = [35, 55, 85, 125, 180]
  if (!Number.isInteger(tier) || tier < 1 || tier > tierCosts.length) {
    throw new RangeError('Upgrade tier must be an integer from 1 to 5')
  }
  return tierCosts[tier - 1] + (family === 'eq' ? 15 : 0)
}

export function upgradeTower(
  state: GameState,
  towerId: number,
  path: UpgradePathId,
): GameState {
  const tower = state.towers.find((entry) => entry.id === towerId)
  if (!tower || state.paused || state.phase === 'paused' || state.phase === 'won' || state.phase === 'lost') {
    return state
  }

  const tier = tower.upgradeTiers[path] + 1
  if (tier > 5) return state
  const node = TOWER_FAMILIES[tower.family].upgrades[path.charCodeAt(0) - 65][tier - 1]
  if (!state.unlockedUpgrades.includes(node.id)) return state

  const otherPaths = (['A', 'B', 'C'] as const).filter(
    (candidate) => candidate !== path && tower.upgradeTiers[candidate] > 0,
  )
  if (otherPaths.length >= 2 || (tier > 2 && otherPaths.length > 0)) return state

  const cost = getTowerUpgradeCost(tower.family, tier)
  if (!state.sandbox && state.coins < cost) return state

  const upgradeTiers = { ...tower.upgradeTiers, [path]: tier }
  const definition = TOWER_FAMILIES[tower.family]
  const baseOperator = tower.family === 'add' ? '+' : tower.family === 'sub' ? '-' : null
  const allowedOps = new Set<AllowedOp>()
  if (baseOperator) allowedOps.add(baseOperator)
  for (const [pathIndex, pathId] of (['A', 'B', 'C'] as const).entries()) {
    for (let index = 0; index < upgradeTiers[pathId]; index++) {
      for (const operator of definition.upgrades[pathIndex][index].operatorsUnlocked) {
        const operation = towerOperatorToAstOperation(operator)
        if (operation) allowedOps.add(operation)
      }
    }
  }

  const updatedTower: TowerInstance = {
    ...tower,
    upgradeTiers,
    allowedOps: [...allowedOps],
    range: definition.range + upgradeTiers.A * 12,
    cooldownMs: Math.max(300, Math.round(definition.cooldownMs * (1 - upgradeTiers.A * 0.1))),
  }
  return {
    ...state,
    coins: state.sandbox ? state.coins : state.coins - cost,
    towers: state.towers.map((entry) => entry.id === towerId ? updatedTower : entry),
  }
}

export function spawnEnemy(state: GameState, options: SpawnEnemyOptions = {}): GameState {
  const enemy = createEnemy(state, options)
  return {
    ...state,
    phase: state.phase === 'ready' ? 'running' : state.phase,
    enemies: [...state.enemies, enemy],
  }
}
export const addEnemy = spawnEnemy

function createEnemy(state: GameState, options: SpawnEnemyOptions): EnemyInstance {
  const archetype = options.archetype ?? 'normal'
  const pathCount = Math.max(1, state.map.paths.length)
  const pathIndex = clamp(
    Math.trunc(options.pathIndex ?? state.enemies.length % pathCount),
    0,
    pathCount - 1,
  )
  const path = state.map.paths[Math.min(pathIndex, state.map.paths.length - 1)] ?? []
  const rawProgress = options.progress ?? 0
  if (!Number.isFinite(rawProgress)) throw new RangeError('Enemy progress must be finite')
  if (
    options.positionOverride &&
    (!Number.isFinite(options.positionOverride.x) || !Number.isFinite(options.positionOverride.y))
  ) {
    throw new RangeError('Enemy position must be finite')
  }
  const progress = clamp(rawProgress, 0, 1)
  const enemyAst = options.ast ?? seededExpression(
    state.grade,
    archetype,
    options.waveNumber ?? state.wave,
    state.seed + (options.seedOffset ?? state.enemies.length),
    options.minTerms,
    options.maxTerms,
  )
  return {
    id: id(),
    archetype,
    ast: enemyAst,
    progress,
    position: options.positionOverride ?? interpolatePath(path, progress),
    pathIndex,
    speedMultiplier: ENEMY_ARCHETYPES[archetype].speedMultiplier,
    frozenRemainingMs: 0,
    summonRemainingMs: archetype === 'boss' ? 7000 : 0,
    splitHandled: options.splitHandled ?? false,
    minion: options.minion ?? false,
  }
}

export function setPaused(state: GameState, paused: boolean): GameState {
  return { ...state, paused, phase: paused ? 'paused' : state.phase === 'paused' ? 'running' : state.phase }
}
export function togglePause(state: GameState): GameState {
  return setPaused(state, !state.paused)
}
export function setSpeed(state: GameState, speed: SimulationSpeed): GameState {
  return { ...state, speed }
}

export function scheduleWave(state: GameState, definition: WaveDefinition): GameState {
  if (!Number.isInteger(definition.number) || definition.number !== state.wave + 1) {
    throw new RangeError('Waves must be scheduled in sequence')
  }
  if (definition.number > state.maxWaves) {
    throw new RangeError('Wave exceeds this game mode limit')
  }
  if (state.paused || state.phase === 'paused' || state.phase === 'won' || state.phase === 'lost') {
    throw new Error('Cannot start a wave while the simulation is paused or finished')
  }
  if (state.enemies.length > 0 || state.scheduledSpawns.length > 0) {
    throw new Error('The previous wave is still active')
  }

  const scheduledSpawns: ScheduledEnemySpawn[] = []
  let spawnIndex = 0
  for (const group of definition.spawns) {
    if (
      !Number.isSafeInteger(group.count) ||
      group.count < 0 ||
      !Number.isFinite(group.intervalMs) ||
      group.intervalMs < 0 ||
      !Number.isFinite(group.startDelayMs) ||
      group.startDelayMs < 0 ||
      !Number.isInteger(group.minTerms) ||
      !Number.isInteger(group.maxTerms) ||
      group.minTerms < 1 ||
      group.maxTerms > 12 ||
      group.minTerms > group.maxTerms
    ) {
      throw new RangeError('Wave spawn group contains invalid bounds')
    }

    for (let index = 0; index < group.count; index++) {
      scheduledSpawns.push({
        archetype: group.archetype,
        remainingMs: group.startDelayMs + index * group.intervalMs,
        waveNumber: definition.number,
        minTerms: group.minTerms,
        maxTerms: group.maxTerms,
        pathIndex: spawnIndex % Math.max(1, state.map.paths.length),
        seedOffset: definition.number * 1000 + spawnIndex,
      })
      spawnIndex++
    }
  }

  return {
    ...state,
    wave: definition.number,
    phase: 'running',
    scheduledSpawns,
  }
}

export function castBlizzard(state: GameState): GameState {
  if (state.blizzardCooldownRemainingMs > 0) return state
  return {
    ...state,
    blizzardRemainingMs: 5000,
    blizzardCooldownRemainingMs: 25000,
    enemies: state.enemies.map((enemy) => ({ ...enemy, frozenRemainingMs: 5000 })),
  }
}

export function castSimplify(state: GameState): GameState {
  if (state.simplifyCooldownRemainingMs > 0) return state
  const enemies = state.enemies.map((enemy) => {
    const allowed: readonly AllowedOp[] = ['+', '-', '*', '/', '^', 'sqrt', '()']
    if (getReducibleNodes(enemy.ast, allowed).length === 0) return enemy
    return { ...enemy, ast: reduceOneStep(enemy.ast, allowed) }
  })
  return {
    ...state,
    enemies,
    simplifyCooldownRemainingMs: 20000,
    effects: [...state.effects, { id: id(), kind: 'simplify', position: { x: 500, y: 300 }, remainingMs: 800 }],
  }
}
export const castSimplification = castSimplify

function splitEnemy(enemy: EnemyInstance, neutralized = false): readonly EnemyInstance[] {
  if (enemy.archetype !== 'splitter' || enemy.splitHandled || neutralized) return []
  const valueAst: ExprNode = { kind: 'value', value: evaluateAst(enemy.ast) }
  return [0, 1].map(() => ({
    ...enemy,
    id: id(),
    archetype: 'normal',
    ast: valueAst,
    progress: clamp(enemy.progress - 0.01, 0, 1),
    speedMultiplier: ENEMY_ARCHETYPES.normal.speedMultiplier,
    splitHandled: true,
  }))
}

function finishState(state: GameState, victory: boolean): GameState {
  const accuracy = state.stats.manualAttempts === 0
    ? 1
    : (state.stats.manualAttempts - state.stats.manualErrors) / state.stats.manualAttempts
  const finish: FinishStats = {
    ...state.stats,
    victory,
    waveReached: state.wave,
    accuracy,
    xpEarned: { ...state.stats.towerXp },
  }
  return { ...state, phase: victory ? 'won' : 'lost', paused: true, finish }
}

/** Validates an exact rational or integer answer against every visible solved enemy. */
export function submitAnswer(state: GameState, answer: string): GameState {
  if (state.phase === 'won' || state.phase === 'lost') return state
  let parsed
  try { parsed = parseRational(answer) } catch {
    return submitError(state)
  }
  const matches = state.enemies.filter((enemy) => {
    if (countTerms(enemy.ast) !== 1) return false
    try { return equals(evaluateAst(enemy.ast), parsed) } catch { return false }
  })
  if (matches.length === 0) return submitError(state)

  let next = state
  const combo = clamp(state.stats.combo + 1, 1, 20)
  const multiplier = Math.min(2, 1 + (combo - 1) * 0.1)
  const baseReward = 12
  let extraEnemies: readonly EnemyInstance[] = []
  const splitterNeutralized = state.towers.some(
    (tower) => tower.family === 'sub' && tower.upgradeTiers.B >= 3,
  )
  for (const enemy of matches) {
    extraEnemies = [...extraEnemies, ...splitEnemy(enemy, splitterNeutralized)]
  }
  next = {
    ...state,
    coins: state.sandbox ? state.coins : state.coins + Math.round(matches.length * baseReward * 1.5 * multiplier),
    enemies: [
      ...state.enemies.filter((enemy) => !matches.some((match) => match.id === enemy.id)),
      ...extraEnemies,
    ],
    stats: {
      ...state.stats,
      manualKills: state.stats.manualKills + matches.length,
      manualAttempts: state.stats.manualAttempts + 1,
      combo,
      bestCombo: Math.max(state.stats.bestCombo, combo),
      totalResolved: state.stats.totalResolved + matches.length,
    },
  }
  return next
}
export const validateAnswer = submitAnswer

function submitError(state: GameState): GameState {
  return {
    ...state,
    stats: {
      ...state.stats,
      manualAttempts: state.stats.manualAttempts + 1,
      manualErrors: state.stats.manualErrors + 1,
      combo: 0,
    },
    effects: [...state.effects, { id: id(), kind: 'error', position: { x: 500, y: 300 }, remainingMs: 500 }],
  }
}

function chooseTarget(tower: TowerInstance, enemies: readonly EnemyInstance[]): EnemyInstance | undefined {
  const candidates = enemies.filter((enemy) => {
    if (Math.hypot(enemy.position.x - tower.position.x, enemy.position.y - tower.position.y) > tower.range) return false
    if (tower.family === 'eq') {
      return countTerms(enemy.ast) === 1 ||
        (tower.upgradeTiers.C >= 3 && countTerms(enemy.ast) === 2)
    }
    return getReducibleNodes(enemy.ast, tower.allowedOps).length > 0
  })
  if (candidates.length === 0) return undefined
  if (tower.targeting === 'strong') return [...candidates].sort((a, b) => countTerms(b.ast) - countTerms(a.ast))[0]
  if (tower.targeting === 'last') return [...candidates].sort((a, b) => a.progress - b.progress)[0]
  return [...candidates].sort((a, b) => b.progress - a.progress)[0]
}

export function stepSimulation(state: GameState, deltaMs: number): GameState {
  if (state.paused || state.phase === 'paused' || state.phase === 'won' || state.phase === 'lost') return state
  if (!Number.isFinite(deltaMs) || deltaMs < 0) {
    throw new RangeError('Frame duration must be a finite, non-negative number of milliseconds')
  }
  const boundedDeltaMs = Math.min(deltaMs, 250)
  let remaining = boundedDeltaMs * state.speed
  const fixedSteps = Math.ceil(remaining / 16)
  let next: GameState = {
    ...state,
    elapsedMs: state.elapsedMs + boundedDeltaMs * state.speed,
    phase: state.phase === 'ready' ? 'running' : state.phase,
  }

  for (let step = 0; step < fixedSteps && remaining > 0; step++) {
    const dt = Math.min(16, remaining)
    remaining -= dt

    let enemies = next.enemies.map((enemy) => {
      const frozen = enemy.frozenRemainingMs > 0
      let newProgress = enemy.progress
      if (!frozen) {
        const baseSpeed = enemy.archetype === 'boss' ? 0.018 : enemy.archetype === 'fast' ? 0.09 : enemy.archetype === 'tank' ? 0.032 : 0.055
        newProgress = clamp(enemy.progress + (baseSpeed * enemy.speedMultiplier * dt) / 1000, 0, 1)
      }
      const path = next.map.paths[Math.min(enemy.pathIndex, next.map.paths.length - 1)] ?? []
      return {
        ...enemy,
        progress: newProgress,
        position: interpolatePath(path, newProgress),
        frozenRemainingMs: Math.max(0, enemy.frozenRemainingMs - dt),
        summonRemainingMs: Math.max(0, enemy.summonRemainingMs - dt),
      }
    })

    const remainingSpawns: ScheduledEnemySpawn[] = []
    for (const spawn of next.scheduledSpawns) {
      const remainingMs = spawn.remainingMs - dt
      if (remainingMs <= 0) {
        enemies.push(createEnemy(next, {
          archetype: spawn.archetype,
          waveNumber: spawn.waveNumber,
          minTerms: spawn.minTerms,
          maxTerms: spawn.maxTerms,
          pathIndex: spawn.pathIndex,
          seedOffset: spawn.seedOffset,
        }))
      } else {
        remainingSpawns.push({ ...spawn, remainingMs })
      }
    }

    // Leaks damage the base by the enemy's remaining terms.
    let leakedLives = next.lives
    const survivors: EnemyInstance[] = []
    for (const enemy of enemies) {
      if (enemy.progress >= 1) {
        if (Number.isFinite(leakedLives)) leakedLives -= countTerms(enemy.ast)
      } else survivors.push(enemy)
    }
    enemies = survivors

    // Boss summons enter immediately in front of the boss.
    for (const enemy of enemies) {
      if (enemy.archetype === 'boss' && countTerms(enemy.ast) > 1 && enemy.summonRemainingMs === 0) {
        enemies = enemies.map((entry) => entry.id === enemy.id
          ? { ...entry, summonRemainingMs: 7000 }
          : entry)
        enemies = [...enemies, createEnemy(next, {
          archetype: 'normal',
          waveNumber: next.wave,
          minTerms: 2,
          maxTerms: 2,
          progress: clamp(enemy.progress - 0.04, 0, 1),
          pathIndex: enemy.pathIndex,
          seedOffset: enemy.id,
          minion: true,
        })]
        break
      }
    }

    let towers = next.towers.map((tower) => ({
      ...tower,
      cooldownRemainingMs: Math.max(0, tower.cooldownRemainingMs - dt),
    }))
    let projectiles = [...next.projectiles]
    let effects = next.effects.map((effect) => ({ ...effect, remainingMs: effect.remainingMs - dt })).filter((effect) => effect.remainingMs > 0)
    let towerKills = next.stats.towerKills
    let totalResolved = next.stats.totalResolved
    let towerXp = { ...next.stats.towerXp }
    let mvpId = next.stats.towerMvpId

    for (let ti = 0; ti < towers.length; ti++) {
      let tower = towers[ti]
      if (tower.cooldownRemainingMs > 0) continue
      const target = chooseTarget(tower, enemies)
      if (!target) continue
      if (tower.family === 'eq') {
        const splitterNeutralized = towers.some(
          (entry) => entry.family === 'sub' && entry.upgradeTiers.B >= 3,
        )
        const targetValue = evaluateAst(target.ast)
        const defeated = tower.upgradeTiers.B >= 4
          ? enemies.filter((enemy) =>
              countTerms(enemy.ast) === 1 && equals(evaluateAst(enemy.ast), targetValue))
          : [target]
        const xpMultiplier = tower.upgradeTiers.B >= 3 ? 2 : 1
        const rewardMultiplier =
          1 +
          (tower.upgradeTiers.B >= 1 ? 0.2 : 0) +
          (tower.upgradeTiers.B >= 3 ? 0.4 : 0) +
          (tower.upgradeTiers.B >= 5 ? 0.4 : 0)
        enemies = [
          ...enemies.filter((enemy) => !defeated.some((entry) => entry.id === enemy.id)),
          ...defeated.flatMap((enemy) => splitEnemy(enemy, splitterNeutralized)),
        ]
        tower = {
          ...tower,
          kills: tower.kills + defeated.length,
          cooldownRemainingMs: tower.cooldownMs,
          xpEarned: tower.xpEarned + defeated.length * xpMultiplier,
        }
        towerKills += defeated.length
        totalResolved += defeated.length
        towerXp.eq += defeated.length * xpMultiplier
        if (!next.sandbox) {
          next = {
            ...next,
            coins: next.coins + Math.round(12 * rewardMultiplier * defeated.length),
          }
        }
        effects = [...effects, {
          id: id(),
          kind: 'onomatopoeia',
          text: defeated.length > 1 ? `=×${defeated.length}` : '=!',
          position: target.position,
          remainingMs: 650,
        }]
      } else {
        const reducibles = getReducibleNodes(target.ast, tower.allowedOps)
        if (reducibles.length === 0) continue
        projectiles = [...projectiles, {
          id: id(),
          towerId: tower.id,
          targetId: target.id,
          position: tower.position,
          speed: 500,
          impactReduced: false,
        }]
        tower = { ...tower, cooldownRemainingMs: tower.cooldownMs }
      }
      towers[ti] = tower
    }

    // Move projectiles and reduce exactly one currently legal AST operation on impact.
    const remainingProjectiles: ProjectileInstance[] = []
    for (const projectile of projectiles) {
      const target = enemies.find((enemy) => enemy.id === projectile.targetId)
      if (!target) continue
      const dx = target.position.x - projectile.position.x
      const dy = target.position.y - projectile.position.y
      const distance = Math.hypot(dx, dy)
      const move = projectile.speed * dt / 1000
      if (distance <= move) {
        const tower = towers.find((entry) => entry.id === projectile.towerId)
        if (tower) {
          let reducedAst = target.ast
          let reductionsApplied = 0
          const reductionLimit = tower.upgradeTiers.A >= 4 ? 2 : 1
          while (reductionsApplied < reductionLimit) {
            if (getReducibleNodes(reducedAst, tower.allowedOps).length === 0) break
            const nextAst = reduceOneStep(reducedAst, tower.allowedOps)
            if (nextAst === reducedAst) break
            reducedAst = nextAst
            reductionsApplied++
          }
          if (reductionsApplied > 0) {
            enemies = enemies.map((enemy) => enemy.id === target.id ? { ...enemy, ast: reducedAst } : enemy)
            const updatedTower = {
              ...tower,
              reductions: tower.reductions + reductionsApplied,
              xpEarned: tower.xpEarned + reductionsApplied,
            }
            towers = towers.map((entry) => entry.id === tower.id ? updatedTower : entry)
            towerXp[tower.family] += reductionsApplied
            effects = [...effects, {
              id: id(),
              kind: 'impact',
              text: reductionsApplied > 1 ? `BAM!×${reductionsApplied}` : 'BAM!',
              position: target.position,
              remainingMs: 500,
            }]
            if (countTerms(reducedAst) === 1) {
              // Equality handling is automatic only for equality towers at range.
            }
          }
        }
      } else {
        remainingProjectiles.push({
          ...projectile,
          position: {
            x: projectile.position.x + dx / distance * move,
            y: projectile.position.y + dy / distance * move,
          },
        })
      }
    }
    projectiles = remainingProjectiles

    const mvpCandidate = [...towers].sort((a, b) => b.reductions - a.reductions)[0]
    if (mvpCandidate) mvpId = mvpCandidate.reductions > 0 ? mvpCandidate.id : mvpId

    next = {
      ...next,
      lives: leakedLives,
      enemies,
      scheduledSpawns: remainingSpawns,
      towers,
      projectiles,
      effects,
      blizzardRemainingMs: Math.max(0, next.blizzardRemainingMs - dt),
      blizzardCooldownRemainingMs: Math.max(0, next.blizzardCooldownRemainingMs - dt),
      simplifyCooldownRemainingMs: Math.max(0, next.simplifyCooldownRemainingMs - dt),
      stats: {
        ...next.stats,
        towerKills,
        totalResolved,
        towerXp,
        towerMvpId: mvpId,
      },
    }
  }

  if (next.lives <= 0) return finishState(next, false)
  if (
    next.wave >= next.maxWaves &&
    next.enemies.length === 0 &&
    next.scheduledSpawns.length === 0
  ) return finishState(next, true)
  return next
}

export function spawnWave(state: GameState, wave: number = state.wave + 1): GameState {
  if (wave < 1) return state
  let next: GameState = { ...state, wave, phase: 'running' }
  const archetypes: readonly EnemyArchetypeId[] = wave % 5 === 0
    ? ['boss']
    : ['normal', 'fast', 'tank', 'splitter']
  const count = Math.min(12, 2 + Math.floor(wave / 2))
  for (let i = 0; i < count; i++) {
    const archetype = archetypes[(i + wave) % archetypes.length]
    next = spawnEnemy(next, { archetype, progress: 0, waveNumber: wave })
  }
  return next
}
export const startWave = spawnWave

export function finishSimulation(state: GameState): GameState {
  return finishState(state, state.lives > 0)
}
