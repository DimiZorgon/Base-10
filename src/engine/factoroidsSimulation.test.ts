import { describe, expect, it } from 'vitest'
import { FactoroidsSimulation, gcd, isPrime } from './factoroidsSimulation'

describe('FactoroidsSimulation', () => {
  it('computes gcd and primality accurately', () => {
    expect(gcd(12, 18)).toBe(6)
    expect(gcd(7, 13)).toBe(1)
    expect(isPrime(2)).toBe(true)
    expect(isPrime(13)).toBe(true)
    expect(isPrime(12)).toBe(false)
    expect(isPrime(1)).toBe(false)
  })

  it('splits composite asteroid into quotient/factor and destroys prime results', () => {
    const sim = new FactoroidsSimulation({ mode: 'factors', rng: () => 0.4 })
    sim.ship.x = 480
    sim.ship.y = 300
    sim.ship.angle = 0
    sim.asteroids = [
      {
        id: 'ast-test',
        x: 640,
        y: 300,
        vx: 0,
        vy: 0,
        radius: 34,
        rotation: 0,
        rotSpeed: 0,
        vertices: [1, 1, 1, 1, 1, 1, 1, 1],
        color: '#dbeafe',
        value: 12,
      },
    ]

    // Shoot factor 3 -> 3 is prime (destroyed), 4 is composite (remains)
    const res1 = sim.fireNumber('3')
    expect(res1.hit).toBe(true)
    expect(res1.bounced).toBe(false)
    expect(sim.asteroids).toHaveLength(1)
    expect(sim.asteroids[0].value).toBe(4)

    // Shoot non-factor 5 -> bounces!
    const resBounce = sim.fireNumber('5')
    expect(resBounce.bounced).toBe(true)
    expect(sim.combo).toBe(0)
  })

  it('reduces fractions and destroys them when irreducible', () => {
    const sim = new FactoroidsSimulation({ mode: 'fractions', rng: () => 0.5 })
    sim.ship.x = 480
    sim.ship.y = 300
    sim.ship.angle = 0
    sim.asteroids = [
      {
        id: 'frac-test',
        x: 620,
        y: 300,
        vx: 0,
        vy: 0,
        radius: 36,
        rotation: 0,
        rotSpeed: 0,
        vertices: [1, 1, 1, 1, 1, 1, 1, 1],
        color: '#dbeafe',
        num: 12,
        den: 24,
      },
    ]

    // Divide by 2 -> 6/12 (still reducible)
    const step1 = sim.fireNumber('2')
    expect(step1.hit).toBe(true)
    expect(step1.destroyed).toBe(false)
    expect(sim.asteroids[0].num).toBe(6)
    expect(sim.asteroids[0].den).toBe(12)

    // Divide by 6 -> 1/2 (irreducible -> destroyed & next wave spawned)
    const step2 = sim.fireNumber('6')
    expect(step2.hit).toBe(true)
    expect(step2.destroyed).toBe(true)
    expect(sim.wave).toBe(2)
  })
})
