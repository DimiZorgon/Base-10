import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ModalDialog } from './ModalDialog'

describe('ModalDialog', () => {
  it('renders native <dialog> without redundant role=dialog or aria-modal and closes via close button', () => {
    const onClose = vi.fn()
    render(
      <ModalDialog open={true} title="Settings" closeLabel="Close modal" onClose={onClose}>
        <p>Dialog body</p>
      </ModalDialog>,
    )

    const dialog = document.querySelector('dialog')
    expect(dialog).not.toBeNull()
    expect(dialog?.hasAttribute('role')).toBe(false)
    expect(dialog?.hasAttribute('aria-modal')).toBe(false)
    expect(dialog?.getAttribute('closedby')).toBe('any')
    expect(screen.getByText('Settings')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close modal' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('does not re-invoke onClose when open transitions from true to false', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <ModalDialog open={true} title="Pause" closeLabel="Close pause" onClose={onClose}>
        <button type="button" onClick={onClose}>
          Resume
        </button>
      </ModalDialog>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(
      <ModalDialog open={false} title="Pause" closeLabel="Close pause" onClose={onClose}>
        <button type="button" onClick={onClose}>
          Resume
        </button>
      </ModalDialog>,
    )
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
