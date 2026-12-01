import { describe, expect, it, vi } from 'vitest'
import { createMathOptions } from '../data/lessons'
import { CometSimulation, GROUND_Y } from './cometSimulation'

describe('CometSimulation', () => {
  it('destroys ALL matching comets at once (multi-kill) and increments combo', () => {
    const sim = new CometSimulation({
      options: createMathOptions({ allowAddition: true, minAddend: 2, maxAddend: 2, totalQuestions: 10 }),
      initialSpeed: 1,
      speedupFactor: 1.1,
      maxSpeed: 4,
      maxComets: 5,
      extraCometsPerWave: 1,
      allowSpeedup: false,
      useFeedback: false,
      rng: () => 0.5,
    })

    // Duplicate comet with same answer
    const first = sim.comets[0]
    sim.comets.push({
      ...first,
      id: 'dup-1',
      x: 700,
      y: 120,
    })

    const res = sim.submitAnswer(String(first.question.answer))
    expect(res.matched).toBe(true)
    expect(res.destroyedCount).toBe(2)
    expect(res.combo).toBe(2)
    expect(sim.multiKills).toBe(1)
    expect(sim.comets).toHaveLength(0)
  })

  it('resets combo and records miss on wrong answer without losing a base', () => {
    const onAudio = vi.fn()
    const sim = new CometSimulation({
      options: createMathOptions({ allowAddition: true, minAddend: 1, maxAddend: 3, totalQuestions: 5 }),
      initialSpeed: 1,
      speedupFactor: 1,
      maxSpeed: 3,
      maxComets: 4,
      extraCometsPerWave: 0,
      allowSpeedup: false,
      useFeedback: false,
      onAudio,
    })
    sim.combo = 4
    const res = sim.submitAnswer('9999')
    expect(res.matched).toBe(false)
    expect(sim.combo).toBe(0)
    expect(sim.wrongAnswers).toBe(1)
    expect(sim.bases.every((b) => b.state === 'shielded')).toBe(true)
    expect(onAudio).toHaveBeenCalledWith('miss', 1)
  })

  it('damages shield then base on impact, and repairs via bonus comet cloud', () => {
    const sim = new CometSimulation({
      options: createMathOptions({ allowTyping: true, minTyping: 5, maxTyping: 5, totalQuestions: 10 }),
      initialSpeed: 1,
      speedupFactor: 1,
      maxSpeed: 3,
      maxComets: 4,
      extraCometsPerWave: 0,
      allowSpeedup: false,
      useFeedback: false,
    })

    const base0 = sim.bases[0]
    sim.comets[0].targetBaseId = base0.id
    sim.comets[0].y = GROUND_Y - 10
    sim.step(0.02)
    expect(base0.state).toBe('unshielded')

    // Trigger bonus comet destruction -> spawns repair cloud
    sim.comets = [
      {
        id: 'bonus-comet',
        question: {
          id: 'q-b',
          prompt: '5',
          answer: 5,
          operation: 'typing',
          format: 'answerLast',
          isBonus: true,
        },
        x: base0.x,
        y: 180,
        vx: 0,
        vy: 30,
        targetBaseId: base0.id,
        radius: 28,
        tailAngle: -Math.PI / 2,
        color: '#fef08a',
        accent: '#ca8a04',
        spawnedAt: 0,
      },
    ]
    const res = sim.submitAnswer('5')
    expect(res.bonusTriggered).toBe(true)
    expect(sim.repairCloud).not.toBeNull()

    // Step until cloud arrives at base0 and restores shield
    for (let i = 0; i < 60; i++) {
      sim.step(0.05)
    }
    expect(base0.state).toBe('shielded')
  })

  it('transitions to lost when all 4 bases are destroyed', () => {
    const sim = new CometSimulation({
      options: createMathOptions({ allowTyping: true, minTyping: 1, maxTyping: 1, totalQuestions: null }),
      initialSpeed: 1,
      speedupFactor: 1,
      maxSpeed: 3,
      maxComets: 4,
      extraCometsPerWave: 0,
      allowSpeedup: false,
      useFeedback: false,
    })
    for (const base of sim.bases) {
      base.state = 'unshielded'
      sim.comets = [
        {
          id: `hit-${base.id}`,
          question: { id: `q-${base.id}`, prompt: '1', answer: 1, operation: 'typing', format: 'answerLast', isBonus: false },
          x: base.x,
          y: GROUND_Y - 5,
          vx: 0,
          vy: 40,
          targetBaseId: base.id,
          radius: 28,
          tailAngle: -Math.PI / 2,
          color: '#dbeafe',
          accent: '#2563eb',
          spawnedAt: 0,
        },
      ]
      sim.step(0.02)
    }
    expect(sim.status).toBe('lost')
  })
})
