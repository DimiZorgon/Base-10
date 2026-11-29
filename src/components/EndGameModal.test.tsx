import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { createSimulation, finishSimulation } from '../engine/simulation'
import EndGameModal from './EndGameModal'

describe('EndGameModal', () => {
  it('formats accuracy as a percentage and includes solve, MVP, and XP totals', () => {
    const state = createSimulation()
    const finish = finishSimulation({
      ...state,
      stats: {
        ...state.stats,
        manualKills: 2,
        towerKills: 3,
        manualAttempts: 4,
        manualErrors: 1,
        towerMvpId: 7,
        towerXp: { add: 5, sub: 2, eq: 0 },
      },
    }).finish!

    render(
      <EndGameModal
        finish={finish}
        language="en"
        towerMvpFamily="add"
        onReplay={() => {}}
        onNextLevel={() => {}}
        onBack={() => {}}
      />,
    )

    expect(screen.getByText('75%')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.getByText('Addition tower')).toBeInTheDocument()
    expect(screen.getByText('7 XP')).toBeInTheDocument()
  })
})
