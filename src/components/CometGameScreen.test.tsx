import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getLessonById } from '../data/lessons'
import { useGameStore } from '../store/useGameStore'
import { CometGameScreen } from './CometGameScreen'

describe('CometGameScreen', () => {
  beforeEach(() => {
    useGameStore.getState().resetAllData()
  })

  it('opens Pause modal and cleanly resumes via both Reprendre and the close X button', () => {
    const lesson = getLessonById('add-01')!
    const onExit = vi.fn()
    const onReplay = vi.fn()

    render(
      <CometGameScreen
        session={{ kind: 'academy', lesson }}
        onExit={onExit}
        onReplay={onReplay}
      />,
    )

    const pauseDialog = document.querySelectorAll('dialog')[0]
    expect(pauseDialog?.hasAttribute('open')).toBe(false)

    // Pause -> Resume via "Reprendre" button
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(pauseDialog?.hasAttribute('open')).toBe(true)

    const resumeButtons = screen.getAllByRole('button', { name: 'Reprendre' })
    // Click the modal body's Reprendre button (last matching button)
    fireEvent.click(resumeButtons[resumeButtons.length - 1])
    expect(pauseDialog?.hasAttribute('open')).toBe(false)

    // Pause again -> Close via the X button (which also has aria-label="Reprendre" inside dialog)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    expect(pauseDialog?.hasAttribute('open')).toBe(true)

    const closeBtnInDialog = pauseDialog.querySelector('button[aria-label="Reprendre"]') as HTMLButtonElement
    expect(closeBtnInDialog).not.toBeNull()
    fireEvent.click(closeBtnInDialog)
    expect(pauseDialog?.hasAttribute('open')).toBe(false)
    expect(onExit).not.toHaveBeenCalled()
  })

  it('toggles desktop numpad visibility via the HUD toggle button', () => {
    const lesson = getLessonById('add-01')!
    render(
      <CometGameScreen
        session={{ kind: 'academy', lesson }}
        onExit={vi.fn()}
        onReplay={vi.fn()}
      />,
    )

    const toggleBtn = screen.getByRole('button', { name: 'Afficher ou masquer le pavé' })
    const aside = document.querySelector('aside')
    expect(aside?.className).not.toContain('lg:hidden')

    fireEvent.click(toggleBtn)
    expect(aside?.className).toContain('lg:hidden')

    fireEvent.click(toggleBtn)
    expect(aside?.className).not.toContain('lg:hidden')
  })
})
