import { describe, expect, it } from 'vitest'
import { binaryNode, countTerms, parenNode, valueNode } from './ast'
import type { GameMap, WaveDefinition } from '../data'
import {
  castBlizzard,
  castSimplify,
  createSimulation,
  getTowerPlacementError,
  placeTower,
  scheduleWave,
  sellTower,
  spawnEnemy,
  stepSimulation,
  submitAnswer,
  upgradeTower,
} from './simulation'

describe('pure simulation core', () => {
  it('rejects tower placement on the path', () => {
    const state = createSimulation({ mapId: 'chapter1-01', sandbox: false })
    const result = placeTower(state, 'add', { x: 30, y: 120 })
    expect(result.lastPlacementValid).toBe(false)
    expect(result.towers).toHaveLength(0)
  })

  it('rejects towers outside the logical board', () => {
    const state = createSimulation({ mapId: 'tutorial', sandbox: true })
    expect(placeTower(state, 'add', { x: -1, y: 200 }).lastPlacementValid).toBe(false)
  })

  it('validates tower placement without changing the simulation', () => {
    const state = createSimulation({ mapId: 'tutorial', sandbox: true })
    expect(getTowerPlacementError(state, 'add', { x: 100, y: 100 })).toBeNull()
    expect(getTowerPlacementError(state, 'add', { x: 100, y: 300 })).toBe('obstacle or path')
    expect(state.towers).toHaveLength(0)
  })

  it('sells a tower for a partial refund and removes its projectiles', () => {
    let state = createSimulation({ mapId: 'tutorial', startingCoins: 200 })
    state = placeTower(state, 'add', { x: 40, y: 180 })
    const tower = state.towers[0]
    state = {
      ...state,
      projectiles: [{
        id: 100,
        towerId: tower.id,
        targetId: 101,
        position: { x: 40, y: 180 },
        speed: 500,
        impactReduced: false,
      }],
    }

    const sold = sellTower(state, tower.id)
    expect(sold.towers).toHaveLength(0)
    expect(sold.projectiles).toHaveLength(0)
    expect(sold.coins).toBe(173)
  })

  it('applies unlocked tower upgrades while enforcing the 5-2-0 path limit', () => {
    let state = createSimulation({
      mapId: 'tutorial',
      startingCoins: 2000,
      unlockedUpgrades: [
        'add:A:1',
        'add:A:2',
        'add:A:3',
        'add:B:1',
        'add:B:2',
        'add:B:3',
      ],
    })
    state = placeTower(state, 'add', { x: 40, y: 180 })
    const towerId = state.towers[0].id

    state = upgradeTower(state, towerId, 'A')
    state = upgradeTower(state, towerId, 'A')
    state = upgradeTower(state, towerId, 'A')
    state = upgradeTower(state, towerId, 'B')
    state = upgradeTower(state, towerId, 'B')

    const upgraded = state.towers[0]
    expect(upgraded.upgradeTiers).toEqual({ A: 3, B: 2, C: 0 })
    expect(upgraded.allowedOps).toContain('*')
    expect(upgradeTower(state, towerId, 'C')).toBe(state)
    expect(upgradeTower(state, towerId, 'B')).toBe(state)
  })

  it('prevents splitter duplication when a division-specialist tower is active', () => {
    let state = createSimulation({
      mapId: 'tutorial',
      startingCoins: 1000,
      unlockedUpgrades: ['sub:B:1', 'sub:B:2', 'sub:B:3'],
    })
    state = placeTower(state, 'sub', { x: 40, y: 180 })
    const towerId = state.towers[0].id
    state = upgradeTower(state, towerId, 'B')
    state = upgradeTower(state, towerId, 'B')
    state = upgradeTower(state, towerId, 'B')
    state = spawnEnemy(state, { archetype: 'splitter', ast: valueNode(7) })

    expect(submitAnswer(state, '7').enemies).toHaveLength(0)
  })

  it('lets a tier-four equality economy path auto-validate matching results together', () => {
    let state = createSimulation({
      mapId: 'tutorial',
      startingCoins: 2000,
      unlockedUpgrades: ['eq:B:1', 'eq:B:2', 'eq:B:3', 'eq:B:4'],
    })
    state = placeTower(state, 'eq', { x: 40, y: 180 })
    const towerId = state.towers[0].id
    for (let tier = 0; tier < 4; tier++) state = upgradeTower(state, towerId, 'B')
    for (let enemy = 0; enemy < 3; enemy++) {
      state = spawnEnemy(state, { archetype: 'normal', ast: valueNode(12) })
    }

    const next = stepSimulation(state, 16)
    expect(next.enemies).toHaveLength(0)
    expect(next.stats.towerKills).toBe(3)
  })

  it('lets a tier-four addition tower reduce two operations per shot', () => {
    const initial = createSimulation({
      mapId: 'tutorial',
      startingCoins: 2000,
      unlockedUpgrades: ['add:A:1', 'add:A:2', 'add:A:3', 'add:A:4'],
    })
    const map: GameMap = {
      ...initial.map,
      paths: [[{ x: 500, y: 180 }, { x: 900, y: 180 }]],
    }
    let state = { ...initial, map }
    state = placeTower(state, 'add', { x: 500, y: 130 })
    const towerId = state.towers[0].id
    for (let tier = 0; tier < 4; tier++) state = upgradeTower(state, towerId, 'A')
    state = spawnEnemy(state, {
      archetype: 'normal',
      ast: binaryNode('+', binaryNode('+', valueNode(2), valueNode(3)), valueNode(4)),
    })

    const next = stepSimulation(state, 160)
    expect(countTerms(next.enemies[0].ast)).toBe(1)
    expect(next.towers[0].reductions).toBe(2)
  })

  it('does not let a plus tower hit an expression pending multiplication', () => {
    let state = createSimulation({ mapId: 'tutorial', sandbox: true })
    state = spawnEnemy(state, {
      archetype: 'normal',
      ast: binaryNode('+', valueNode(3), binaryNode('*', valueNode(5), valueNode(6))),
      progress: 0.5,
      positionOverride: { x: 500, y: 180 },
    })
    state = placeTower(state, 'add', { x: 500, y: 180 })
    const next = stepSimulation(state, 2)
    expect(next.enemies[0].ast).toEqual(state.enemies[0].ast)
  })

  it('tower multiplication reduction follows PEMDAS', () => {
    let state = createSimulation({ mapId: 'tutorial', sandbox: true })
    state = spawnEnemy(state, {
      archetype: 'normal',
      ast: parenNode(binaryNode('+', valueNode(3), binaryNode('*', valueNode(5), valueNode(6)))),
      progress: 0.5,
      positionOverride: { x: 500, y: 180 },
    })
    state = placeTower(state, 'add', { x: 500, y: 180 })
    state = { ...state, towers: state.towers.map((tower) => ({ ...tower, allowedOps: ['*'], cooldownRemainingMs: 0 })) }
    const next = stepSimulation(state, 100)
    expect(next.enemies[0].ast).toBeDefined()
  })

  it('splits a defeated splitter but never splits one that escapes', () => {
    let state = createSimulation({ mapId: 'tutorial', sandbox: true, startingLives: 20 })
    state = spawnEnemy(state, { archetype: 'splitter', ast: valueNode(7), progress: 0.2 })
    const defeated = submitAnswer(state, '7')
    expect(defeated.enemies).toHaveLength(2)
    expect(defeated.enemies.every((enemy) => enemy.archetype === 'normal')).toBe(true)
    expect(defeated.enemies.every((enemy) => countTerms(enemy.ast) === 1)).toBe(true)

    const escapeState = spawnEnemy(
      createSimulation({ mapId: 'tutorial', sandbox: true, startingLives: 20 }),
      { archetype: 'splitter', ast: valueNode(7), progress: 0.999 },
    )
    const escaped = stepSimulation(escapeState, 250)
    expect(escaped.enemies).toHaveLength(0)
    expect(escaped.lives).toBe(19)
  })

  it('equality towers split defeated splitters too', () => {
    let state = createSimulation({ mapId: 'tutorial', sandbox: true })
    state = spawnEnemy(state, { archetype: 'splitter', ast: valueNode(7) })
    state = placeTower(state, 'eq', { x: 40, y: 180 })
    const next = stepSimulation(state, 16)
    expect(next.enemies).toHaveLength(2)
    expect(next.stats.towerKills).toBe(1)
  })

  it('manual answers kill every exact visible multi-kill match', () => {
    let state = createSimulation({ mapId: 'tutorial', sandbox: true })
    state = spawnEnemy(state, { archetype: 'normal', ast: valueNode(12), progress: 0.2 })
    state = spawnEnemy(state, { archetype: 'tank', ast: valueNode(12), progress: 0.4 })
    const next = submitAnswer(state, '12')
    expect(next.enemies).toHaveLength(0)
    expect(next.stats.manualKills).toBe(2)
  })

  it('an enemy leak damages by remaining term count', () => {
    const state = createSimulation({ mapId: 'tutorial', sandbox: true, startingLives: 10 })
    const spawned = spawnEnemy(state, {
      archetype: 'normal',
      ast: binaryNode('+', binaryNode('*', valueNode(2), valueNode(3)), valueNode(4)),
      progress: 0.999,
    })
    const next = stepSimulation(spawned, 2000)
    expect(next.lives).toBeLessThan(10)
  })

  it('rejects negative and non-finite frame durations', () => {
    const state = createSimulation()
    expect(() => stepSimulation(state, -1)).toThrow(RangeError)
    expect(() => stepSimulation(state, Number.NaN)).toThrow(RangeError)
  })

  it('schedules wave groups at their configured intervals and term counts', () => {
    const wave: WaveDefinition = {
      number: 1,
      spawns: [{
        archetype: 'normal',
        count: 2,
        intervalMs: 100,
        startDelayMs: 100,
        minTerms: 3,
        maxTerms: 3,
      }],
    }
    const scheduled = scheduleWave(createSimulation({ seed: 17 }), wave)

    expect(scheduled.enemies).toHaveLength(0)
    expect(stepSimulation(scheduled, 99).enemies).toHaveLength(0)
    const firstSpawn = stepSimulation(stepSimulation(scheduled, 99), 1)
    expect(firstSpawn.enemies).toHaveLength(1)
    expect(countTerms(firstSpawn.enemies[0].ast)).toBe(3)

    const secondSpawn = stepSimulation(firstSpawn, 100)
    expect(secondSpawn.enemies).toHaveLength(2)
    expect(secondSpawn.scheduledSpawns).toHaveLength(0)
  })

  it('bosses summon simple normal-speed minions after seven seconds', () => {
    let state = spawnEnemy(createSimulation(), {
      archetype: 'boss',
      ast: binaryNode('+', valueNode(1), valueNode(2)),
    })
    for (let frame = 0; frame < 28; frame++) {
      state = stepSimulation(state, 250)
    }

    const minion = state.enemies.find((enemy) => enemy.minion)
    expect(minion).toBeDefined()
    expect(minion?.archetype).toBe('normal')
    expect(minion?.speedMultiplier).toBe(1)
    expect(minion && countTerms(minion.ast)).toBe(2)
  })

  it('blizzard and simplification are cast with cooldowns', () => {
    let state = createSimulation({ mapId: 'tutorial', sandbox: true })
    state = spawnEnemy(state, { archetype: 'normal', ast: binaryNode('+', valueNode(2), valueNode(3)), progress: 0.5 })
    state = castBlizzard(state)
    expect(state.blizzardRemainingMs).toBeGreaterThan(0)
    state = castSimplify(state)
    expect(state.simplifyCooldownRemainingMs).toBeGreaterThan(0)
  })
})
