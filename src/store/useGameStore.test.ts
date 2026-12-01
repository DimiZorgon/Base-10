import { beforeEach, describe, expect, it } from 'vitest'
import { useGameStore } from './useGameStore'

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetAllData()
  })

  it('manages multiple profiles and protects the last remaining profile', () => {
    const store = useGameStore.getState()
    expect(store.profiles).toHaveLength(1)

    const p2 = store.createProfile('Ada')
    expect(useGameStore.getState().profiles).toHaveLength(2)
    expect(useGameStore.getState().activeProfileId).toBe(p2.id)

    useGameStore.getState().renameProfile(p2.id, 'Ada Lovelace')
    expect(useGameStore.getState().profiles.find((p) => p.id === p2.id)?.name).toBe(
      'Ada Lovelace',
    )

    useGameStore.getState().deleteProfile(p2.id)
    expect(useGameStore.getState().profiles).toHaveLength(1)

    // Cannot delete the last profile
    const remainingId = useGameStore.getState().profiles[0].id
    useGameStore.getState().deleteProfile(remainingId)
    expect(useGameStore.getState().profiles).toHaveLength(1)
  })

  it('keeps Top 10 Hall of Fame scores sorted descending per difficulty', () => {
    for (let i = 1; i <= 12; i++) {
      useGameStore.getState().recordArcadeScore('cadet', `Pilot ${i}`, i * 100, i, 90)
    }
    const cadetScores = useGameStore
      .getState()
      .highScores.filter((h) => h.difficulty === 'cadet')
    expect(cadetScores).toHaveLength(10)
    expect(cadetScores[0].score).toBe(1200)
    expect(cadetScores[9].score).toBe(300)
  })

  it('exports and validates imported JSON save data', () => {
    useGameStore.getState().setLocale('en')
    useGameStore.getState().recordLessonResult('add-01', {
      score: 640,
      wave: 2,
      questionsAnswered: 20,
      correctAnswers: 19,
      wrongAnswers: 1,
      bestCombo: 9,
      multiKills: 1,
      basesRemaining: 4,
      accuracy: 95,
      won: true,
      starsEarned: 3,
    })

    const exported = useGameStore.getState().exportSaveJson()
    useGameStore.getState().resetAllData()
    expect(useGameStore.getState().locale).toBe('fr')

    expect(useGameStore.getState().importSaveJson('{"bad":true}')).toBe(false)
    expect(useGameStore.getState().importSaveJson(exported)).toBe(true)
    expect(useGameStore.getState().locale).toBe('en')
    expect(useGameStore.getState().profiles[0].lessonStars['add-01']).toBe(3)
  })
})
