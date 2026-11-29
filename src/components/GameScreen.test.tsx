import { fireEvent, render, screen } from '@testing-library/react'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { createSimulation, placeTower, setPaused } from '../engine/simulation'
import GameScreen from './GameScreen'

beforeAll(() => {
  Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
    configurable: true,
    value: () => null,
  })
})

function renderScreen(overrides: Partial<React.ComponentProps<typeof GameScreen>> = {}) {
  const props: React.ComponentProps<typeof GameScreen> = {
    state: createSimulation({ sandbox: true }),
    mode: 'sandbox',
    grade: 'lycee',
    language: 'en',
    answer: '',
    selectedTowerFamily: null,
    selectedTowerId: null,
    placementPosition: null,
    placementValid: null,
    onAnswerChange: vi.fn(),
    onSubmitAnswer: vi.fn(),
    onBoardClick: vi.fn(),
    onBoardHover: vi.fn(),
    onSelectTowerFamily: vi.fn(),
    onSetTowerTargeting: vi.fn(),
    onUpgradeTower: vi.fn(),
    onSellTower: vi.fn(),
    onSetPaused: vi.fn(),
    onSetSpeed: vi.fn(),
    onCastBlizzard: vi.fn(),
    onCastSimplify: vi.fn(),
    onStartWave: vi.fn(),
    onBack: vi.fn(),
    onReplay: vi.fn(),
    onNextLevel: vi.fn(),
    onOpenUpgradeTree: vi.fn(),
    onSandboxSpawn: vi.fn(),
    ...overrides,
  }
  return { props, ...render(<GameScreen {...props} />) }
}

describe('GameScreen', () => {
  it('renders the gameplay HUD and sandbox spawn controls', () => {
    renderScreen()
    expect(screen.getByText('Lives')).toBeInTheDocument()
    expect(screen.getByText('Coins')).toBeInTheDocument()
    expect(screen.getByText('Wave')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Spawn enemy' })).toBeInTheDocument()
  })

  it('lets keyboard users move the board cursor and place or select', () => {
    const onBoardClick = vi.fn()
    renderScreen({ onBoardClick })
    const canvas = screen.getByRole('application')

    fireEvent.keyDown(canvas, { key: 'ArrowRight' })
    fireEvent.keyDown(canvas, { key: 'Enter' })

    expect(onBoardClick).toHaveBeenCalledWith({ x: 60, y: 40 })
  })

  it('spawns a bounded sandbox enemy from the selected archetype', () => {
    const onSandboxSpawn = vi.fn()
    renderScreen({ onSandboxSpawn })

    fireEvent.change(screen.getByLabelText('Enemy type'), { target: { value: 'boss' } })
    fireEvent.change(screen.getByLabelText('Minimum Number of terms'), { target: { value: '4' } })
    fireEvent.change(screen.getByLabelText('Maximum Number of terms'), { target: { value: '10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Spawn enemy' }))

    expect(onSandboxSpawn).toHaveBeenCalledWith({ archetype: 'boss', minTerms: 4, maxTerms: 10 })
  })

  it('clamps sandbox term bounds to 1–12', () => {
    const onSandboxSpawn = vi.fn()
    renderScreen({ onSandboxSpawn })
    fireEvent.change(screen.getByLabelText('Minimum Number of terms'), { target: { value: '99' } })
    fireEvent.change(screen.getByLabelText('Maximum Number of terms'), { target: { value: '-3' } })
    fireEvent.click(screen.getByRole('button', { name: 'Spawn enemy' }))
    expect(onSandboxSpawn).toHaveBeenCalledWith({ archetype: 'normal', minTerms: 1, maxTerms: 12 })
  })

  it('disables sandbox spawning while the simulation is paused', () => {
    renderScreen({ state: setPaused(createSimulation({ sandbox: true }), true) })
    expect(screen.getByRole('button', { name: 'Spawn enemy' })).toBeDisabled()
  })

  it('exposes an available in-game tower upgrade', () => {
    let state = createSimulation({ sandbox: true })
    state = placeTower(state, 'add', { x: 40, y: 180 })
    const onUpgradeTower = vi.fn()

    renderScreen({
      state,
      selectedTowerId: state.towers[0].id,
      onUpgradeTower,
    })

    fireEvent.click(screen.getByRole('button', { name: /Sharp pencil/ }))
    expect(onUpgradeTower).toHaveBeenCalledWith(state.towers[0].id, 'A')
  })

  it('marks a completed upgrade path as maxed instead of locked', () => {
    let state = createSimulation({ sandbox: true })
    state = placeTower(state, 'add', { x: 40, y: 180 })
    state = {
      ...state,
      unlockedUpgrades: ['add:A:1', 'add:A:2', 'add:A:3', 'add:A:4', 'add:A:5'],
      towers: state.towers.map((tower) => ({
        ...tower,
        upgradeTiers: { ...tower.upgradeTiers, A: 5 },
      })),
    }

    renderScreen({ state, selectedTowerId: state.towers[0].id })
    expect(screen.getByText(/Path A · Max tier/)).toBeInTheDocument()
  })
})
