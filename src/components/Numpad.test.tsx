import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import Numpad from './Numpad'

describe('Numpad', () => {
  it('sends entered digits and submits the current answer', () => {
    const onChange = vi.fn()
    const onSubmit = vi.fn()

    render(
      <Numpad
        grade="primaire"
        value="12"
        onChange={onChange}
        onSubmit={onSubmit}
      />,
    )

    expect(screen.getByRole('status', { name: 'Saisissez le résultat' })).toHaveTextContent('12')
    fireEvent.click(screen.getByRole('button', { name: '3' }))
    expect(onChange).toHaveBeenCalledWith('123')

    fireEvent.click(screen.getByRole('button', { name: 'Valider le résultat' }))
    expect(onSubmit).toHaveBeenCalledOnce()
  })

  it('offers negative answers from Collège and fractions only in Lycée', () => {
    const onChange = vi.fn()

    const { rerender } = render(
      <Numpad grade="college" value="" onChange={onChange} onSubmit={vi.fn()} />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Signe négatif' }))
    expect(onChange).toHaveBeenLastCalledWith('-')
    expect(screen.queryByRole('button', { name: 'Fraction' })).not.toBeInTheDocument()

    rerender(
      <Numpad grade="lycee" value="" onChange={onChange} onSubmit={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Fraction' })).toBeInTheDocument()
  })

  it('does not expose a negative sign at the Primaire level', () => {
    render(
      <Numpad grade="primaire" value="" onChange={vi.fn()} onSubmit={vi.fn()} />,
    )

    expect(screen.queryByRole('button', { name: 'Signe négatif' })).not.toBeInTheDocument()
  })

  it('accepts one fraction separator only after a numerator is entered', () => {
    const onChange = vi.fn()
    const { rerender } = render(
      <Numpad grade="lycee" value="" onChange={onChange} onSubmit={vi.fn()} />,
    )

    expect(screen.getByRole('button', { name: 'Fraction' })).toBeDisabled()
    rerender(
      <Numpad grade="lycee" value="3" onChange={onChange} onSubmit={vi.fn()} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Fraction' }))
    expect(onChange).toHaveBeenLastCalledWith('3/')

    rerender(
      <Numpad grade="lycee" value="3/4" onChange={onChange} onSubmit={vi.fn()} />,
    )
    expect(screen.getByRole('button', { name: 'Fraction' })).toBeDisabled()
  })

  it('localizes accessible controls when English is selected', () => {
    render(
      <Numpad
        grade="lycee"
        language="en"
        value="3"
        onChange={vi.fn()}
        onSubmit={vi.fn()}
      />,
    )

    expect(screen.getByRole('region', { name: 'Enter the result' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Fraction' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Submit answer' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Delete last character' })).toBeInTheDocument()
  })
})
