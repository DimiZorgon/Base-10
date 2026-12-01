import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { useGameStore } from './store/useGameStore'

describe('App navigation', () => {
  beforeEach(() => {
    useGameStore.getState().resetAllData()
  })

  it('renders Base-10 main menu with all 6 TuxMath modes and navigates to Academy (52 lessons)', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'BASE-10' })).toBeInTheDocument()
    expect(screen.getByText('Académie')).toBeInTheDocument()
    expect(screen.getByText('Arcade')).toBeInTheDocument()
    expect(screen.getByText('Campagne')).toBeInTheDocument()
    expect(screen.getByText('Partie perso')).toBeInTheDocument()
    expect(screen.getByText('Factoroids !')).toBeInTheDocument()
    expect(screen.getByText('Multijoueur local')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Académie'))
    expect(screen.getByText('Académie d’Entraînement')).toBeInTheDocument()
    expect(screen.getByText('Toutes (52)')).toBeInTheDocument()
  })

  it('navigates to Factoroids mode selector and Multiplayer setup', () => {
    render(<App />)

    fireEvent.click(screen.getByText('Factoroids !'))
    expect(screen.getByText('Mode Facteurs')).toBeInTheDocument()
    expect(screen.getByText('Mode Fractions')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Retour'))
    fireEvent.click(screen.getByText('Multijoueur local'))
    expect(screen.getByText('Multijoueur Local (Hotseat)')).toBeInTheDocument()
    expect(screen.getByText('Course au score')).toBeInTheDocument()
    expect(screen.getByText('Élimination')).toBeInTheDocument()
  })
})
