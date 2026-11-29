import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import CampaignMap from './CampaignMap'
import { useGameStore } from '../store/useGameStore'

describe('CampaignMap', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().resetSave()
  })

  it('shows ten campaign levels and prevents locked map selection', () => {
    const onSelectMap = vi.fn()
    render(<CampaignMap onSelectMap={onSelectMap} />)

    const levelButtons = screen.getAllByRole('button', { name: /Campagne (1|2|3|4|5|6|7|8|9|10)/ })
    expect(levelButtons).toHaveLength(10)

    fireEvent.click(screen.getByRole('button', { name: /Campagne 1.*Cahier Seyès|Cahier Seyès.*Campagne 1/i }))
    expect(onSelectMap).toHaveBeenCalledWith('chapter1-01', 'primaire')

    const locked = screen.getByRole('button', { name: /Campagne 2.*Verrouillé/i })
    expect(locked).toBeDisabled()
    fireEvent.click(locked)
    expect(onSelectMap).not.toHaveBeenCalledWith('chapter1-02', expect.anything())
  })

  it('shows per-grade medals and progress for completed maps', () => {
    useGameStore.getState().recordMapCompletion('chapter1-01', 'primaire', 'gold')
    useGameStore.getState().recordMapCompletion('chapter1-01', 'college', 'silver')

    render(<CampaignMap />)
    const mapCard = screen.getByTestId('map-card-chapter1-01')
    expect(within(mapCard).getByText('Primaire')).toBeInTheDocument()
    expect(within(mapCard).getByText(/or/i)).toBeInTheDocument()
  })

  it('supports accessible map and difficulty labels', () => {
    render(<CampaignMap />)
    expect(screen.getByRole('heading', { name: 'Campagne' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Difficulté' })).toBeInTheDocument()
  })

  it('syncs difficulty when the grade prop changes', () => {
    const { rerender } = render(<CampaignMap grade="primaire" />)
    expect(screen.getByRole('radio', { name: 'Primaire' })).toBeChecked()

    rerender(<CampaignMap grade="college" />)
    expect(screen.getByRole('radio', { name: 'Collège' })).toBeChecked()
  })

  it('renders campaign copy from the active language dictionary', () => {
    useGameStore.getState().setLanguage('en')
    render(<CampaignMap />)

    expect(screen.getByRole('heading', { name: 'Campaign' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Difficulty' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Campaign 1.*Seyes notebook/i })).toBeInTheDocument()
  })
})
