import type { FactoroidsMode, FactoroidsStats } from '../data/types'
import type { AudioCue } from './audio'
import { pickRandom, randInt, type RandomFn } from './mathcards'

export const FACTOR_WIDTH = 960
export const FACTOR_HEIGHT = 600

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a))
  let y = Math.abs(Math.trunc(b))
  while (y !== 0) {
    const t = x % y
    x = y
    y = t
  }
  return x || 1
}

export function isPrime(n: number): boolean {
  if (n < 2) return false
  if (n === 2) return true
  if (n % 2 === 0) return false
  for (let i = 3; i * i <= n; i += 2) {
    if (n % i === 0) return false
  }
  return true
}

export interface AsteroidEntity {
  id: string
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  rotation: number
  rotSpeed: number
  vertices: number[] // radial offsets for comic polygon
  color: string
  // mode === 'factors'
  value?: number
  // mode === 'fractions'
  num?: number
  den?: number
}

export interface FactorLaser {
  fromX: number
  fromY: number
  toX: number
  toY: number
  color: string
  ttl: number
  maxTtl: number
}

export interface FactorParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  ttl: number
  maxTtl: number
}

export interface FactorCallout {
  text: string
  x: number
  y: number
  color: string
  ttl: number
  maxTtl: number
}

export interface ShipState {
  x: number
  y: number
  vx: number
  vy: number
  angle: number
  lives: number
  invulnTimer: number
  thrusting: boolean
  rotateDir: -1 | 0 | 1
}

export interface FactoroidsConfig {
  mode: FactoroidsMode
  rng?: RandomFn
  onAudio?: (cue: AudioCue, combo?: number) => void
}

const ASTEROID_COLORS = ['#dbeafe', '#dcfce7', '#ffedd5', '#f3e8ff', '#fef9c3']
const PRIME_POOL = [2, 3, 5, 7, 11]

export class FactoroidsSimulation {
  readonly mode: FactoroidsMode
  private readonly rng: RandomFn
  private readonly onAudio?: (cue: AudioCue, combo?: number) => void

  status: 'playing' | 'paused' | 'gameover' = 'playing'
  ship: ShipState
  asteroids: AsteroidEntity[] = []
  lasers: FactorLaser[] = []
  particles: FactorParticle[] = []
  callouts: FactorCallout[] = []

  score = 0
  wave = 1
  combo = 0
  bestCombo = 0
  asteroidsDestroyed = 0
  shotsFired = 0
  shotsHit = 0
  screenShake = 0
  elapsed = 0

  private seq = 0

  constructor(config: FactoroidsConfig) {
    this.mode = config.mode
    this.rng = config.rng ?? Math.random
    this.onAudio = config.onAudio
    this.ship = {
      x: FACTOR_WIDTH / 2,
      y: FACTOR_HEIGHT / 2,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      lives: 3,
      invulnTimer: 2.0,
      thrusting: false,
      rotateDir: 0,
    }
    this.spawnWave(1)
  }

  private emitAudio(cue: AudioCue, combo = 1): void {
    this.onAudio?.(cue, combo)
  }

  setPaused(paused: boolean): void {
    if (this.status === 'gameover') return
    this.status = paused ? 'paused' : 'playing'
  }

  private makeVertices(): number[] {
    const verts: number[] = []
    const sides = 8
    for (let i = 0; i < sides; i++) {
      verts.push(0.82 + this.rng() * 0.3)
    }
    return verts
  }

  private createCompositeValue(wave: number): number {
    const maxFactorCount = Math.min(4, 2 + Math.floor((wave - 1) / 2))
    const factorCount = randInt(2, maxFactorCount, this.rng)
    const maxPrimeIdx = Math.min(PRIME_POOL.length - 1, 1 + Math.floor(wave / 2))
    let val = 1
    for (let i = 0; i < factorCount; i++) {
      const p = PRIME_POOL[randInt(0, maxPrimeIdx, this.rng)]
      if (val * p <= 180) {
        val *= p
      }
    }
    return val < 4 || isPrime(val) ? 12 : val
  }

  private createReducibleFraction(wave: number): { num: number; den: number } {
    const maxK = Math.min(9, 3 + wave)
    const k = randInt(2, maxK, this.rng)
    let a = randInt(1, 5 + Math.floor(wave / 2), this.rng)
    let b = randInt(a + 1, 7 + wave, this.rng)
    const g = gcd(a, b)
    a = Math.max(1, Math.floor(a / g))
    b = Math.max(a + 1, Math.floor(b / g))
    return { num: a * k, den: b * k }
  }

  private spawnAsteroidAt(
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius: number,
    payload: { value?: number; num?: number; den?: number },
  ): void {
    this.asteroids.push({
      id: `ast-${++this.seq}`,
      x,
      y,
      vx,
      vy,
      radius,
      rotation: this.rng() * Math.PI * 2,
      rotSpeed: (this.rng() - 0.5) * 1.4,
      vertices: this.makeVertices(),
      color: pickRandom(ASTEROID_COLORS, this.rng),
      ...payload,
    })
  }

  private spawnWave(wave: number): void {
    const count = Math.min(9, 2 + wave)
    for (let i = 0; i < count; i++) {
      let x = randInt(60, FACTOR_WIDTH - 60, this.rng)
      let y = randInt(60, FACTOR_HEIGHT - 60, this.rng)
      // Keep safe distance from ship
      if (Math.hypot(x - this.ship.x, y - this.ship.y) < 160) {
        x = (x + FACTOR_WIDTH / 2) % FACTOR_WIDTH
        y = (y + FACTOR_HEIGHT / 2) % FACTOR_HEIGHT
      }
      const angle = this.rng() * Math.PI * 2
      const speed = 28 + wave * 5 + this.rng() * 22

      if (this.mode === 'factors') {
        const value = this.createCompositeValue(wave)
        this.spawnAsteroidAt(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 34, {
          value,
        })
      } else {
        const frac = this.createReducibleFraction(wave)
        this.spawnAsteroidAt(x, y, Math.cos(angle) * speed, Math.sin(angle) * speed, 36, {
          num: frac.num,
          den: frac.den,
        })
      }
    }
  }

  findTargetedAsteroid(): AsteroidEntity | null {
    const dirX = Math.cos(this.ship.angle)
    const dirY = Math.sin(this.ship.angle)
    let best: AsteroidEntity | null = null
    let bestScore = Infinity

    for (const ast of this.asteroids) {
      const dx = ast.x - this.ship.x
      const dy = ast.y - this.ship.y
      const dist = Math.hypot(dx, dy)
      if (dist < 1) return ast
      const dot = (dx * dirX + dy * dirY) / dist
      // Generous ~20 degree half-cone (cos(0.35) ~ 0.939)
      if (dot >= 0.93) {
        const angularPenalty = (1 - dot) * 600
        const metric = dist + angularPenalty
        if (metric < bestScore) {
          bestScore = metric
          best = ast
        }
      }
    }
    return best
  }

  private addBurst(x: number, y: number, color: string, count = 12): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + this.rng() * 0.3
      const spd = 60 + this.rng() * 120
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        size: 4 + this.rng() * 4,
        color,
        ttl: 0.45,
        maxTtl: 0.45,
      })
    }
  }

  private addCallout(text: string, x: number, y: number, color: string): void {
    this.callouts.push({
      text,
      x: Math.max(70, Math.min(FACTOR_WIDTH - 70, x)),
      y: Math.max(40, Math.min(FACTOR_HEIGHT - 40, y)),
      color,
      ttl: 0.85,
      maxTtl: 0.85,
    })
  }

  fireNumber(raw: string): { hit: boolean; bounced: boolean; destroyed: boolean } {
    if (this.status !== 'playing') return { hit: false, bounced: false, destroyed: false }
    const val = Number.parseInt(raw.trim(), 10)
    if (!Number.isFinite(val)) return { hit: false, bounced: false, destroyed: false }

    this.shotsFired += 1
    const target = this.findTargetedAsteroid()

    if (!target) {
      this.lasers.push({
        fromX: this.ship.x,
        fromY: this.ship.y,
        toX: this.ship.x + Math.cos(this.ship.angle) * 420,
        toY: this.ship.y + Math.sin(this.ship.angle) * 420,
        color: '#94a3b8',
        ttl: 0.16,
        maxTtl: 0.16,
      })
      this.emitAudio('laser', 1)
      return { hit: false, bounced: false, destroyed: false }
    }

    if (this.mode === 'factors') {
      const current = target.value ?? 1
      if (val >= 2 && val < current && current % val === 0) {
        this.shotsHit += 1
        this.combo += 1
        if (this.combo > this.bestCombo) this.bestCombo = this.combo

        const quotient = current / val
        const valPrime = isPrime(val)
        const quotPrime = isPrime(quotient)

        this.lasers.push({
          fromX: this.ship.x,
          fromY: this.ship.y,
          toX: target.x,
          toY: target.y,
          color: '#16a34a',
          ttl: 0.2,
          maxTtl: 0.2,
        })

        // Remove parent asteroid
        this.asteroids = this.asteroids.filter((a) => a.id !== target.id)
        this.addBurst(target.x, target.y, '#16a34a', 14)

        const newAsteroidsValues: number[] = []
        if (!valPrime) newAsteroidsValues.push(val)
        if (!quotPrime) newAsteroidsValues.push(quotient)

        if (newAsteroidsValues.length === 0) {
          this.asteroidsDestroyed += 1
          this.score += 120 * Math.min(3, 1 + Math.floor(this.combo / 3) * 0.25)
          this.addCallout(`${val}×${quotient} PRIME!`, target.x, target.y - 16, '#16a34a')
          this.emitAudio('explode', this.combo)
        } else {
          this.score += 75 * Math.min(3, 1 + Math.floor(this.combo / 3) * 0.25)
          const perp = this.ship.angle + Math.PI / 2
          newAsteroidsValues.forEach((childVal, idx) => {
            const sign = idx === 0 ? 1 : -1
            const spd = 48 + this.wave * 5
            this.spawnAsteroidAt(
              target.x + Math.cos(perp) * 14 * sign,
              target.y + Math.sin(perp) * 14 * sign,
              Math.cos(perp) * spd * sign + target.vx * 0.4,
              Math.sin(perp) * spd * sign + target.vy * 0.4,
              Math.max(24, target.radius - 6),
              { value: childVal },
            )
          })
          this.addCallout(`${val} × ${quotient}!`, target.x, target.y - 16, '#ea580c')
          this.emitAudio('factorSplit', this.combo)
        }

        this.score = Math.round(this.score)
        this.checkWaveCleared()
        return { hit: true, bounced: false, destroyed: newAsteroidsValues.length === 0 }
      }
    } else {
      const num = target.num ?? 1
      const den = target.den ?? 1
      if (val >= 2 && num % val === 0 && den % val === 0) {
        this.shotsHit += 1
        this.combo += 1
        if (this.combo > this.bestCombo) this.bestCombo = this.combo

        const newNum = num / val
        const newDen = den / val
        const simplified = gcd(newNum, newDen) === 1

        this.lasers.push({
          fromX: this.ship.x,
          fromY: this.ship.y,
          toX: target.x,
          toY: target.y,
          color: '#2563eb',
          ttl: 0.2,
          maxTtl: 0.2,
        })

        if (simplified) {
          this.asteroids = this.asteroids.filter((a) => a.id !== target.id)
          this.asteroidsDestroyed += 1
          this.score += Math.round(140 * Math.min(3, 1 + Math.floor(this.combo / 3) * 0.25))
          this.addBurst(target.x, target.y, '#2563eb', 16)
          this.addCallout(`${newNum}/${newDen} OK!`, target.x, target.y - 16, '#16a34a')
          this.emitAudio('explode', this.combo)
          this.checkWaveCleared()
          return { hit: true, bounced: false, destroyed: true }
        } else {
          target.num = newNum
          target.den = newDen
          target.radius = Math.max(26, target.radius - 4)
          this.score += Math.round(80 * Math.min(3, 1 + Math.floor(this.combo / 3) * 0.25))
          this.addBurst(target.x, target.y, '#2563eb', 8)
          this.addCallout(`÷${val} → ${newNum}/${newDen}`, target.x, target.y - 16, '#2563eb')
          this.emitAudio('factorSplit', this.combo)
          return { hit: true, bounced: false, destroyed: false }
        }
      }
    }

    // Bounce! Wrong factor/divisor
    this.combo = 0
    this.lasers.push({
      fromX: this.ship.x,
      fromY: this.ship.y,
      toX: target.x,
      toY: target.y,
      color: '#dc2626',
      ttl: 0.16,
      maxTtl: 0.16,
    })
    this.addCallout('BOING!', target.x, target.y - 16, '#dc2626')
    this.emitAudio('bounce')
    return { hit: false, bounced: true, destroyed: false }
  }

  private checkWaveCleared(): void {
    if (this.asteroids.length === 0) {
      this.wave += 1
      this.ship.invulnTimer = 2.0
      this.emitAudio('levelUp')
      this.addCallout(`VAGUE ${this.wave}!`, FACTOR_WIDTH / 2, 120, '#2563eb')
      this.spawnWave(this.wave)
    }
  }

  private wrap(value: number, max: number): number {
    if (value < 0) return value + max
    if (value >= max) return value - max
    return value
  }

  step(rawDt: number): void {
    if (this.status !== 'playing') return
    const dt = Math.min(0.05, Math.max(0, rawDt))
    this.elapsed += dt

    if (this.screenShake > 0) this.screenShake = Math.max(0, this.screenShake - dt)
    if (this.ship.invulnTimer > 0) this.ship.invulnTimer = Math.max(0, this.ship.invulnTimer - dt)

    // Ship controls
    this.ship.angle += this.ship.rotateDir * 3.1 * dt
    if (this.ship.thrusting) {
      this.ship.vx += Math.cos(this.ship.angle) * 260 * dt
      this.ship.vy += Math.sin(this.ship.angle) * 260 * dt
    }
    // Gentle space drag for smooth control
    const damping = Math.pow(0.45, dt)
    this.ship.vx *= damping
    this.ship.vy *= damping
    this.ship.x = this.wrap(this.ship.x + this.ship.vx * dt, FACTOR_WIDTH)
    this.ship.y = this.wrap(this.ship.y + this.ship.vy * dt, FACTOR_HEIGHT)

    // Asteroids
    for (const ast of this.asteroids) {
      ast.x = this.wrap(ast.x + ast.vx * dt, FACTOR_WIDTH)
      ast.y = this.wrap(ast.y + ast.vy * dt, FACTOR_HEIGHT)
      ast.rotation += ast.rotSpeed * dt

      if (this.ship.invulnTimer <= 0) {
        const dist = Math.hypot(ast.x - this.ship.x, ast.y - this.ship.y)
        if (dist < ast.radius + 14) {
          this.ship.lives -= 1
          this.ship.invulnTimer = 2.5
          this.combo = 0
          this.screenShake = 0.28
          this.addBurst(this.ship.x, this.ship.y, '#dc2626', 18)
          this.emitAudio('shieldHit')
          if (this.ship.lives <= 0) {
            this.status = 'gameover'
            this.emitAudio('lose')
            return
          }
        }
      }
    }

    this.lasers = this.lasers
      .map((l) => ({ ...l, ttl: l.ttl - dt }))
      .filter((l) => l.ttl > 0)

    this.particles = this.particles
      .map((p) => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        ttl: p.ttl - dt,
      }))
      .filter((p) => p.ttl > 0)

    this.callouts = this.callouts
      .map((c) => ({ ...c, y: c.y - 32 * dt, ttl: c.ttl - dt }))
      .filter((c) => c.ttl > 0)
  }

  getStats(): FactoroidsStats {
    const accuracy =
      this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 100
    return {
      mode: this.mode,
      score: Math.round(this.score),
      wave: this.wave,
      asteroidsDestroyed: this.asteroidsDestroyed,
      shotsFired: this.shotsFired,
      shotsHit: this.shotsHit,
      bestCombo: this.bestCombo,
      accuracy,
    }
  }
}
