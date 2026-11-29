import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { MAX_SAVE_JSON_CHARS, useGameStore } from '../store/useGameStore'
import SettingsModal from './SettingsModal'

describe('SettingsModal', () => {
  beforeEach(() => {
    localStorage.clear()
    useGameStore.getState().resetSave()
  })

  it('updates grade, language, and mute preferences in the store', () => {
    render(<SettingsModal />)

    fireEvent.change(screen.getByLabelText('Niveau scolaire'), {
      target: { value: 'college' },
    })
    fireEvent.change(screen.getByLabelText('Langue'), {
      target: { value: 'en' },
    })
    fireEvent.click(screen.getByRole('switch', { name: 'Audio' }))

    expect(useGameStore.getState()).toMatchObject({
      grade: 'college',
      language: 'en',
      muted: true,
    })
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeInTheDocument()
  })

  it('rejects invalid save data with translated feedback', async () => {
    render(<SettingsModal />)
    const file = new File(['{"not":"a save"}'], 'invalid.json', {
      type: 'application/json',
    })
    Object.defineProperty(file, 'text', {
      value: vi.fn().mockResolvedValue('{"not":"a save"}'),
    })

    fireEvent.change(screen.getByLabelText('Importer une sauvegarde'), {
      target: { files: [file] },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le fichier de sauvegarde est invalide ou incompatible.',
    )
  })

  it('rejects oversized imports before reading their contents', async () => {
    render(<SettingsModal />)
    const readFile = vi.fn()
    const file = new File(['x'], 'oversized.json', { type: 'application/json' })
    Object.defineProperties(file, {
      size: { value: MAX_SAVE_JSON_CHARS + 1 },
      text: { value: readFile },
    })

    fireEvent.change(screen.getByLabelText('Importer une sauvegarde'), {
      target: { files: [file] },
    })

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Le fichier de sauvegarde est invalide ou incompatible.',
    )
    expect(readFile).not.toHaveBeenCalled()
  })

  it('exports the save and confirms reset in-app with translated feedback', async () => {
    const createObjectURL = vi.fn(() => 'blob:save')
    const revokeObjectURL = vi.fn()
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: createObjectURL,
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: revokeObjectURL,
    })
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    render(<SettingsModal />)
    fireEvent.click(screen.getByRole('button', { name: 'Exporter la sauvegarde' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Sauvegarde exportée.',
    )
    expect(createObjectURL).toHaveBeenCalledOnce()
    expect(click).toHaveBeenCalledOnce()
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:save')

    fireEvent.change(screen.getByLabelText('Niveau scolaire'), {
      target: { value: 'lycee' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser la sauvegarde' }))
    expect(screen.getByRole('alertdialog')).toHaveTextContent(
      'Effacer toute la progression locale ?',
    )
    expect(useGameStore.getState().grade).toBe('lycee')

    fireEvent.click(screen.getByRole('button', { name: 'Confirmer' }))
    await waitFor(() => expect(useGameStore.getState().grade).toBe('primaire'))
    expect(screen.getByRole('status')).toHaveTextContent('Réinitialiser la sauvegarde')
  })
})
