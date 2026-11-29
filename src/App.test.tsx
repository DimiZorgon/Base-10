import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('Base-10 application shell', () => {
  it('identifies the game and explains its core objective', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'BASE-10' })).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Prêt·e à défendre la base ?' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/protéger la base/i)).toBeInTheDocument()
  })
})
