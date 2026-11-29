import { describe, expect, it } from 'vitest'
import {
  CAMPAIGN_WAVES,
  ENEMY_ARCHETYPES,
  GRADES,
  getCampaignWaves,
  MAP_IDS,
  MAPS,
  TOWER_FAMILIES,
  TOWER_OPERATORS,
  TUTORIAL_WAVES,
  UI_DICTIONARY,
  createArcadeWave,
} from './index'

describe('Base-10 catalogues', () => {
  it('defines every grade and the three five-tier tower paths', () => {
    expect(GRADES).toEqual(['primaire', 'college', 'lycee'])
    expect(Object.keys(TOWER_FAMILIES)).toEqual(['add', 'sub', 'eq'])
    expect(TOWER_OPERATORS).toContain('()')

    for (const tower of Object.values(TOWER_FAMILIES)) {
      expect(tower.upgrades).toHaveLength(3)
      for (const path of tower.upgrades) {
        expect(path).toHaveLength(5)
        expect(path[0].xpCost).toBe(0)
      }
    }
  })

  it('includes all enemy archetypes and ten campaign maps plus tutorial', () => {
    expect(Object.keys(ENEMY_ARCHETYPES)).toEqual([
      'normal',
      'fast',
      'tank',
      'splitter',
      'boss',
    ])
    expect(MAPS).toHaveLength(11)
    expect(MAPS.map((map) => map.id)).toEqual(MAP_IDS)

    for (const map of MAPS) {
      expect(map).toMatchObject({ width: 1000, height: 600 })
      expect(map.themeId).toBeTruthy()
      expect(map.paths.length).toBeGreaterThan(0)
      expect(map.paths[0].length).toBeGreaterThan(1)
      for (const path of map.paths) {
        for (const point of path) {
          expect(point.x).toBeGreaterThanOrEqual(0)
          expect(point.x).toBeLessThanOrEqual(1000)
          expect(point.y).toBeGreaterThanOrEqual(0)
          expect(point.y).toBeLessThanOrEqual(600)
        }
      }
      for (const rect of map.obstacles) {
        expect(Object.keys(rect).sort()).toEqual(['height', 'width', 'x', 'y'])
        expect(rect.x).toBeGreaterThanOrEqual(0)
        expect(rect.y).toBeGreaterThanOrEqual(0)
        expect(rect.x + rect.width).toBeLessThanOrEqual(map.width)
        expect(rect.y + rect.height).toBeLessThanOrEqual(map.height)
      }
    }
  })

  it('provides campaign waves for each map and non-empty tutorial waves', () => {
    expect(Object.keys(CAMPAIGN_WAVES)).toHaveLength(10)
    expect(TUTORIAL_WAVES.length).toBeGreaterThan(0)
    for (const waves of Object.values(CAMPAIGN_WAVES)) {
      expect(waves.length).toBeGreaterThanOrEqual(3)
      expect(waves.every((wave) => wave.spawns.length > 0)).toBe(true)
    }
    expect(createArcadeWave(5, 'primaire').spawns[0].archetype).toBe('boss')
    expect(
      getCampaignWaves('chapter1-05', 'lycee')[4].spawns[0].maxTerms,
    ).toBeGreaterThan(
      getCampaignWaves('chapter1-05', 'primaire')[4].spawns[0].maxTerms,
    )
    expect(createArcadeWave(5, 'lycee').spawns[0].maxTerms).toBeGreaterThan(
      createArcadeWave(1, 'primaire').spawns[0].maxTerms,
    )
    expect(() => createArcadeWave(0, 'primaire')).toThrow(RangeError)
  })

  it('keeps the complete UI dictionary structurally identical in French and English', () => {
    expect(Object.keys(UI_DICTIONARY.fr).sort()).toEqual(
      Object.keys(UI_DICTIONARY.en).sort(),
    )
    expect(Object.values(UI_DICTIONARY.fr).every(Boolean)).toBe(true)
    expect(Object.values(UI_DICTIONARY.en).every(Boolean)).toBe(true)
  })
})
