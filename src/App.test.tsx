import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import App from './App'

describe('Base-10 application', () => {
  beforeAll(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      configurable: true,
      value: () => null,
    })
  })

  beforeEach(() => localStorage.clear())

  it('shows the playable game modes in the main menu', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'BASE-10' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tutoriel/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Campagne/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Bac à sable/ })).toBeInTheDocument()
  })

  it('starts tutorial play and schedules its first wave', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: /Tutoriel/ }))

    expect(screen.getByRole('application')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Commencer' }))
    expect(screen.getByText('1/3')).toBeInTheDocument()
  })
})
