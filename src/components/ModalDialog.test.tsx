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
})
