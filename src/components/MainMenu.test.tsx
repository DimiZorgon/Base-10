import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import MainMenu from './MainMenu'
import { useGameStore } from '../store/useGameStore'

describe('MainMenu', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().resetSave()
  })

  it('persists grade selection and exposes every main menu action', () => {
    const callbacks = {
      onTutorial: vi.fn(),
      onCampaign: vi.fn(),
      onSandbox: vi.fn(),
      onArcade: vi.fn(),
      onTowerUpgrades: vi.fn(),
      onSettings: vi.fn(),
    }

    render(<MainMenu {...callbacks} />)

    fireEvent.click(screen.getByRole('radio', { name: 'Collège' }))
    expect(useGameStore.getState().grade).toBe('college')
    expect(screen.getByRole('radio', { name: 'Collège' })).toBeChecked()

    fireEvent.click(screen.getByRole('button', { name: 'Tutoriel' }))
    fireEvent.click(screen.getByRole('button', { name: 'Campagne' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bac à sable' }))
    fireEvent.click(screen.getByRole('button', { name: 'Arcade infini' }))
    fireEvent.click(screen.getByRole('button', { name: 'Arbre des tours' }))
    fireEvent.click(screen.getByRole('button', { name: 'Paramètres' }))

    expect(callbacks.onTutorial).toHaveBeenCalledOnce()
    expect(callbacks.onCampaign).toHaveBeenCalledOnce()
    expect(callbacks.onSandbox).toHaveBeenCalledOnce()
    expect(callbacks.onArcade).toHaveBeenCalledOnce()
    expect(callbacks.onTowerUpgrades).toHaveBeenCalledOnce()
    expect(callbacks.onSettings).toHaveBeenCalledOnce()
  })

  it('uses accessible names and a labeled grade fieldset', () => {
    render(<MainMenu />)
    expect(screen.getByRole('group', { name: 'Niveau scolaire' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'BASE-10' })).toBeInTheDocument()
  })
})
