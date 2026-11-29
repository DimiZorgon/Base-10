import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { TOWER_UPGRADE_NODES } from '../data'
import { useGameStore } from '../store/useGameStore'
import TowerUpgradeTreeModal from './TowerUpgradeTreeModal'

describe('TowerUpgradeTreeModal', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().resetSave()
  })

  it('shows all 45 upgrades and per-family XP balances', () => {
    useGameStore.getState().addTowerXp('add', 20)
    useGameStore.getState().addTowerXp('sub', 30)

    render(<TowerUpgradeTreeModal />)

    expect(screen.getAllByTestId(/^upgrade-node-/)).toHaveLength(45)
    for (const [family, xp] of [
      ['Tour Addition', 20],
      ['Tour Soustraction', 30],
      ['Tour Égalité', 0],
    ] as const) {
      const familyHeading = screen.getByRole('heading', { name: family })
      expect(within(familyHeading.parentElement!).getByText(new RegExp(`${xp} XP`)))
        .toBeInTheDocument()
    }
  })

  it('localizes upgrade names and descriptions in English', () => {
    useGameStore.getState().setLanguage('en')
    render(<TowerUpgradeTreeModal />)

    expect(screen.getByRole('heading', { name: 'Addition tower' })).toBeInTheDocument()
    expect(screen.getByText('Sharp pencil')).toBeInTheDocument()
    expect(screen.getByText('Slightly increases the fire rate.')).toBeInTheDocument()
  })

  it('enables upgrades only with family XP and the preceding tier unlocked', () => {
    const tierTwo = TOWER_UPGRADE_NODES.find(
      (node) => node.id === 'add:A:2',
    )!
    render(<TowerUpgradeTreeModal />)

    const tierTwoButton = screen.getByRole('button', { name: /Longue règle/ })
    const tierThreeButton = screen.getByRole('button', { name: /Double trait/ })
    expect(tierTwoButton).toBeDisabled()
    expect(tierThreeButton).toBeDisabled()

    act(() => useGameStore.getState().addTowerXp('add', tierTwo.xpCost))
    expect(screen.getByRole('button', { name: /Longue règle/ })).toBeEnabled()
    fireEvent.click(screen.getByRole('button', { name: /Longue règle/ }))

    expect(useGameStore.getState().unlockedUpgrades).toContain(tierTwo.id)
    expect(useGameStore.getState().towerXp.add).toBe(0)
    expect(screen.getByRole('button', { name: /Longue règle/ })).toBeDisabled()
    expect(screen.getByRole('button', { name: /Double trait/ })).toBeDisabled()
  })
})
