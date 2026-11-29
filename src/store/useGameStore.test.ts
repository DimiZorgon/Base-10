import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  exportSave,
  GAME_STORE_STORAGE_KEY,
  importSave,
  parseSave,
  SAVE_VERSION,
  useGameStore,
} from './useGameStore'
import type { GameSaveData } from './useGameStore'

describe('game save store', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().resetSave()
  })

  it('persists profile, progression, XP, unlocks, and arcade best locally', () => {
    const store = useGameStore.getState()
    store.setGrade('lycee')
    store.setLanguage('en')
    store.setMuted(true)
    store.recordMapCompletion('chapter1-01', 'lycee', 'gold')
    store.addTowerXp('add', 25)
    store.unlockUpgrade('add', 'A', 2)
    store.setArcadeBest({ wave: 8, score: 1200 })

    const saved = JSON.parse(localStorage.getItem(GAME_STORE_STORAGE_KEY) ?? 'null')
    expect(saved.state.grade).toBe('lycee')
    expect(saved.state.language).toBe('en')
    expect(saved.state.muted).toBe(true)
    expect(saved.state.mapProgress['chapter1-01'].lycee.medal).toBe('gold')
    expect(saved.state.towerXp.add).toBe(5)
    expect(saved.state.unlockedMaps).toContain('chapter1-02')
    expect(saved.state.unlockedUpgrades).toContain('add:A:2')
    expect(saved.state.arcadeBest).toEqual({ wave: 8, score: 1200 })
  })

  it('exports and imports only schema-valid save data', () => {
    const store = useGameStore.getState()
    store.setGrade('college')
    store.addTowerXp('eq', 10)
    const json = exportSave()

    useGameStore.getState().resetSave()
    expect(importSave(json)).toEqual({ success: true })
    expect(useGameStore.getState().grade).toBe('college')
    expect(useGameStore.getState().towerXp.eq).toBe(10)
  })

  it('unlocks campaign maps sequentially and spends XP on available tree nodes', () => {
    const store = useGameStore.getState()
    store.recordMapCompletion('chapter1-01', 'primaire', 'silver')
    expect(useGameStore.getState().unlockedMaps).toContain('chapter1-02')
    expect(useGameStore.getState().mapProgress['chapter1-01']?.primaire?.medal).toBe('silver')

    store.addTowerXp('add', 20)
    expect(useGameStore.getState().unlockUpgrade('add', 'A', 2)).toBe(true)
    expect(useGameStore.getState().towerXp.add).toBe(0)
    expect(useGameStore.getState().unlockedUpgrades).toContain('add:A:2')
  })

  it('rejects malformed, unsupported, and impossible saves without changing state', () => {
    useGameStore.getState().setGrade('lycee')
    const currentGrade = useGameStore.getState().grade
    const validSave = JSON.parse(useGameStore.getState().exportSave()) as GameSaveData
    const impossibleUnlock = {
      ...validSave,
      state: {
        ...validSave.state,
        unlockedMaps: ['tutorial', 'chapter1-01', 'chapter1-03'],
      },
    }
    const unknownField = {
      ...validSave,
      state: { ...validSave.state, unexpected: true },
    }

    for (const invalid of [
      '{',
      JSON.stringify({ version: 99, state: {} }),
      JSON.stringify({
        version: 1,
        state: { ...useGameStore.getState(), grade: 'graduate' },
      }),
      JSON.stringify({
        ...validSave,
        state: {
          ...validSave.state,
          unlockedUpgrades: ['add:A:3'],
        },
      }),
      JSON.stringify(impossibleUnlock),
      JSON.stringify(unknownField),
    ]) {
      expect(useGameStore.getState().importSave(invalid).success).toBe(false)
      expect(useGameStore.getState().grade).toBe(currentGrade)
    }
  })

  it('rejects oversized saves before parsing the JSON payload', () => {
    const parse = vi.spyOn(JSON, 'parse')

    expect(parseSave(' '.repeat(100_001))).toBeNull()
    expect(parse).not.toHaveBeenCalled()
  })

  it('does not silently hide unexpected JSON parser failures', () => {
    vi.spyOn(JSON, 'parse').mockImplementation(() => {
      throw new RangeError('Unexpected parser failure')
    })

    expect(() => parseSave('{}')).toThrow(RangeError)
  })

  it('ignores and logs invalid browser-persisted state during hydration', async () => {
    useGameStore.getState().resetSave()
    localStorage.setItem(
      GAME_STORE_STORAGE_KEY,
      JSON.stringify({
        state: { grade: 'graduate' },
        version: SAVE_VERSION,
      }),
    )
    const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined)

    await useGameStore.persist.rehydrate()

    expect(useGameStore.getState().grade).toBe('primaire')
    expect(warning).toHaveBeenCalledWith(
      expect.stringContaining('Ignoring invalid Base-10 save data'),
    )
  })

  it('resets persisted data to safe defaults', () => {
    useGameStore.getState().setGrade('lycee')
    useGameStore.getState().addTowerXp('sub', 30)

    useGameStore.getState().resetSave()

    expect(useGameStore.getState().grade).toBe('primaire')
    expect(useGameStore.getState().towerXp.sub).toBe(0)
    const persisted = JSON.parse(localStorage.getItem(GAME_STORE_STORAGE_KEY) ?? 'null')
    expect(persisted.state.grade).toBe('primaire')
    expect(persisted.state.towerXp.sub).toBe(0)
  })
})
