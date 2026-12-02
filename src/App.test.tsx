import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { useGameStore } from './store/useGameStore'

describe('App navigation & URL routing', () => {
  beforeEach(() => {
    useGameStore.getState().resetAllData()
    window.history.replaceState(null, '', '/')
  })

  it('updates browser URL when navigating to Academy and back', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'BASE-10' })).toBeInTheDocument()
    fireEvent.click(screen.getByText('Académie'))
    expect(window.location.pathname).toBe('/academie')
    expect(screen.getByText('Académie d’Entraînement')).toBeInTheDocument()
    expect(screen.getByText('Toutes (52)')).toBeInTheDocument()
  })

  it('supports direct deep-linking to /arcade/cadet and /factoroids/fractions', () => {
    window.history.replaceState(null, '', '/arcade/cadet')
    const { unmount } = render(<App />)
    expect(screen.getAllByText('Élève Cadet').length).toBeGreaterThan(0)
    expect(document.querySelector('canvas')).not.toBeNull()
    expect(document.title).toContain('Élève Cadet')
    unmount()

    window.history.replaceState(null, '', '/factoroids/fractions')
    render(<App />)
    expect(screen.getByText('Mode Fractions')).toBeInTheDocument()
    expect(document.querySelector('canvas')).not.toBeNull()
    expect(document.title).toContain('Fractions')
  })

  it('navigates to Factoroids and Multiplayer and updates pathname', () => {
    render(<App />)

    fireEvent.click(screen.getByText('Factoroids !'))
    expect(window.location.pathname).toBe('/factoroids')
    expect(screen.getByText('Mode Facteurs')).toBeInTheDocument()
    expect(screen.getByText('Mode Fractions')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Retour'))
    expect(window.location.pathname).toBe('/')

    fireEvent.click(screen.getByText('Multijoueur local'))
    expect(window.location.pathname).toBe('/multijoueur')
    expect(screen.getByText('Multijoueur Local (Hotseat)')).toBeInTheDocument()
  })
})
