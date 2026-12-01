import { describe, expect, it, vi } from 'vitest'
import { createAudioPlayer } from './audio'

function createMockAudioContext() {
  const osc = {
    type: 'sine' as OscillatorType,
    frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
    start: vi.fn(),
    stop: vi.fn(),
  }
  const gain = {
    gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    connect: vi.fn(),
  }
  const ctx = {
    currentTime: 1,
    state: 'suspended' as AudioContextState,
    destination: {},
    resume: vi.fn().mockResolvedValue(undefined),
    createOscillator: vi.fn(() => osc),
    createGain: vi.fn(() => gain),
  }
  return { ctx: ctx as unknown as AudioContext, osc, gain }
}

describe('createAudioPlayer', () => {
  it('unlocks suspended AudioContext and plays combo-scaled cues when unmuted', async () => {
    const { ctx, osc } = createMockAudioContext()
    const player = createAudioPlayer(() => ctx)

    await player.unlock()
    expect(ctx.resume).toHaveBeenCalledTimes(1)

    player.play('laser', 3)
    expect(ctx.createOscillator).toHaveBeenCalledTimes(1)
    expect(osc.frequency.setValueAtTime).toHaveBeenCalled()

    player.setMuted(true)
    player.play('explode', 1)
    expect(ctx.createOscillator).toHaveBeenCalledTimes(1)
  })
})
