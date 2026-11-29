import { afterEach, describe, expect, it, vi } from 'vitest'
import { createAudioPlayer } from './audio'
import type { AudioContextFactory } from './audio'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('game audio player', () => {
  it('does not create Web Audio nodes when muted', () => {
    const contextFactory = vi.fn(() => {
      throw new Error('The audio context should not be created')
    })
    const player = createAudioPlayer(contextFactory)

    player.setMuted(true)
    player.play('hit')

    expect(contextFactory).not.toHaveBeenCalled()
    expect(player.isMuted()).toBe(true)
  })

  it('reuses the audio context and pitches operation sounds with the combo', () => {
    const oscillator = {
      type: 'sine' as OscillatorType,
      frequency: { setValueAtTime: vi.fn() },
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    }
    const gain = {
      gain: {
        setValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
    }
    const context = {
      currentTime: 2,
      destination: {},
      state: 'running' as AudioContextState,
      resume: vi.fn(async () => undefined),
      createOscillator: vi.fn(() => oscillator),
      createGain: vi.fn(() => gain),
    }
    const contextFactory: AudioContextFactory = vi.fn(
      () => context as unknown as AudioContext,
    )
    const player = createAudioPlayer(contextFactory)

    player.play('*', 2)
    player.play('+', 1)

    expect(contextFactory).toHaveBeenCalledOnce()
    expect(oscillator.frequency.setValueAtTime.mock.calls[0][0]).toBeCloseTo(585.76)
    expect(oscillator.frequency.setValueAtTime.mock.calls[0][1]).toBe(2)
    expect(oscillator.start).toHaveBeenCalledTimes(2)
  })
})
