import type { CometGameStats, MathOptions, MathQuestion } from '../data/types'
import type { AudioCue } from './audio'
import { MathDeck, pickRandom, type RandomFn } from './mathcards'

export const PLAYFIELD_WIDTH = 960
export const PLAYFIELD_HEIGHT = 600
export const GROUND_Y = 532
export const CANNON_X = 480
export const CANNON_Y = 528

export type BaseHealthState = 'shielded' | 'unshielded' | 'destroyed'

export interface BaseStation {
  id: number
  x: number
  y: number
  state: BaseHealthState
  hitFlash: number
  repairGlow: number
}

export interface CometEntity {
  id: string
  question: MathQuestion
  x: number
  y: number
  vx: number
  vy: number
  targetBaseId: number
  radius: number
  tailAngle: number
  color: string
  accent: string
  spawnedAt: number
}

export interface LaserBeam {
  id: string
  fromX: number
  fromY: number
  toX: number
  toY: number
  ttl: number
  maxTtl: number
  color: string
}

export interface ComicParticle {
  x: number
  y: number
  vx: number
  vy: number
  size: number
  color: string
  ttl: number
  maxTtl: number
}

export interface ComicCallout {
  id: string
  text: string
  x: number
  y: number
  color: string
  ttl: number
  maxTtl: number
  scale: number
}

export interface RepairCloud {
  x: number
  y: number
  targetBaseId: number
  phase: 'approaching' | 'raining' | 'leaving'
  timer: number
}

export interface CometSimulationConfig {
  options: MathOptions
  initialSpeed: number
  speedupFactor: number
  maxSpeed: number
  maxComets: number
  extraCometsPerWave: number
  allowSpeedup: boolean
  useFeedback: boolean
  questionsPerWave?: number
  rng?: RandomFn
  onAudio?: (cue: AudioCue, combo?: number) => void
}

export interface SubmitAnswerResult {
  matched: boolean
  destroyedCount: number
  bonusTriggered: boolean
  scoreGained: number
  combo: number
}

const BASE_POSITIONS = [140, 305, 655, 820]

const OP_COLORS: Record<MathQuestion['operation'], { color: string; accent: string }> = {
  typing: { color: '#dbeafe', accent: '#2563eb' },
  add: { color: '#dcfce7', accent: '#16a34a' },
  sub: { color: '#e0f2fe', accent: '#0284c7' },
  mul: { color: '#ffedd5', accent: '#ea580c' },
  div: { color: '#f3e8ff', accent: '#9333ea' },
  order: { color: '#fef9c3', accent: '#ca8a04' },
}

export class CometSimulation {
  readonly config: CometSimulationConfig
  private readonly rng: RandomFn
  private readonly deck: MathDeck
  private readonly questionsPerWave: number

  status: 'playing' | 'paused' | 'won' | 'lost' = 'playing'
  bases: BaseStation[]
  comets: CometEntity[] = []
  lasers: LaserBeam[] = []
  particles: ComicParticle[] = []
  callouts: ComicCallout[] = []
  repairCloud: RepairCloud | null = null

  cannonAngle = -Math.PI / 2
  cannonRecoil = 0
  repairChanceStep: 1 | 2 | 3 = 1
  score = 0
  wave = 1
  combo = 0
  bestCombo = 0
  multiKills = 0
  questionsAnswered = 0
  correctAnswers = 0
  wrongAnswers = 0
  screenShake = 0
  elapsed = 0

  private adaptiveMultiplier = 1
  private recentHeights: number[] = []
  private spawnTimer = 0.4
  private waveDestroyedCount = 0
  private entitySeq = 0

  constructor(config: CometSimulationConfig) {
    this.config = config
    this.rng = config.rng ?? Math.random
    this.deck = new MathDeck(config.options, this.rng)
    this.questionsPerWave = Math.max(8, config.questionsPerWave ?? config.options.avgQuestionsPerList)
    this.bases = BASE_POSITIONS.map((x, idx) => ({
      id: idx,
      x,
      y: GROUND_Y - 6,
      state: 'shielded',
      hitFlash: 0,
      repairGlow: 0,
    }))
    // Spawn an immediate first comet so the canvas feels alive at frame 1
    this.spawnComet()
  }

  private emitAudio(cue: AudioCue, combo = 1): void {
    this.config.onAudio?.(cue, combo)
  }

  get currentBaseSpeed(): number {
    const waveSteps = this.config.allowSpeedup ? this.wave - 1 : 0
    const raw =
      this.config.initialSpeed *
      Math.pow(this.config.speedupFactor, waveSteps) *
      this.adaptiveMultiplier
    return Math.min(this.config.maxSpeed, Math.max(0.45, raw))
  }

  get currentMaxComets(): number {
    const extra = this.config.allowSpeedup
      ? (this.wave - 1) * this.config.extraCometsPerWave
      : 0
    return Math.min(18, this.config.maxComets + extra)
  }

  get remainingQuestions(): number | null {
    const inDeck = this.deck.remainingCount()
    if (inDeck === null) return null
    return inDeck + this.comets.length
  }

  get totalQuestions(): number | null {
    return this.deck.totalCount()
  }

  get comboMultiplier(): number {
    if (this.combo <= 1) return 1
    return Math.min(3, 1 + Math.floor((this.combo - 1) / 2) * 0.25)
  }

  get repairChancePercent(): 33 | 66 | 100 {
    if (this.repairChanceStep === 1) return 33
    if (this.repairChanceStep === 2) return 66
    return 100
  }

  setPaused(paused: boolean): void {
    if (this.status === 'won' || this.status === 'lost') return
    this.status = paused ? 'paused' : 'playing'
  }

  private survivingBases(): BaseStation[] {
    return this.bases.filter((b) => b.state !== 'destroyed')
  }

  private spawnComet(): boolean {
    const aliveBases = this.survivingBases()
    if (aliveBases.length === 0) return false
    if (this.comets.length >= this.currentMaxComets) return false

    const question = this.deck.drawNext()
    if (!question) return false

    const targetBase = pickRandom(aliveBases, this.rng)
    const startX = Math.max(
      70,
      Math.min(PLAYFIELD_WIDTH - 70, targetBase.x + (this.rng() - 0.5) * 210),
    )
    const startY = -26
    const dx = targetBase.x - startX
    const dy = targetBase.y - 18 - startY
    const dist = Math.hypot(dx, dy) || 1
    // Base pixel velocity: speed=1.0 -> ~46 px/s (~11 seconds fall)
    const pxSpeed = (38 + this.currentBaseSpeed * 26) * (question.isBonus ? 1.15 : 1)

    const palette = question.isBonus
      ? { color: '#fef08a', accent: '#ca8a04' }
      : OP_COLORS[question.operation]

    this.comets.push({
      id: `c-${++this.entitySeq}`,
      question,
      x: startX,
      y: startY,
      vx: (dx / dist) * pxSpeed,
      vy: (dy / dist) * pxSpeed,
      targetBaseId: targetBase.id,
      radius: question.prompt.length > 10 ? 34 : 28,
      tailAngle: Math.atan2(-dy, -dx),
      color: palette.color,
      accent: palette.accent,
      spawnedAt: this.elapsed,
    })

    return true
  }

  private spawnExplosion(x: number, y: number, color: string, count = 12): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (this.rng() - 0.5) * 0.4
      const speed = 70 + this.rng() * 140
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 4 + this.rng() * 5,
        color,
        ttl: 0.42,
        maxTtl: 0.42,
      })
    }
  }

  private addCallout(text: string, x: number, y: number, color: string, scale = 1): void {
    this.callouts.push({
      id: `call-${++this.entitySeq}`,
      text,
      x: Math.max(80, Math.min(PLAYFIELD_WIDTH - 80, x)),
      y: Math.max(48, Math.min(GROUND_Y - 40, y)),
      color,
      ttl: 0.85,
      maxTtl: 0.85,
      scale,
    })
  }

  private tryTriggerRepairCloud(): boolean {
    const damaged =
      this.bases.find((b) => b.state === 'destroyed') ??
      this.bases.find((b) => b.state === 'unshielded')
    if (!damaged) {
      // All desks already shielded -> bonus callout & points
      this.score += 150
      this.addCallout('BOUCLIERS MAX +150!', CANNON_X, 160, '#ca8a04', 1.15)
      return false
    }

    const chance = this.repairChanceStep === 3 ? 1 : this.repairChanceStep / 3
    if (this.rng() < chance) {
      this.repairChanceStep = 1
      this.repairCloud = {
        x: damaged.x < CANNON_X ? -60 : PLAYFIELD_WIDTH + 60,
        y: 120,
        targetBaseId: damaged.id,
        phase: 'approaching',
        timer: 0,
      }
      return true
    }

    this.repairChanceStep = this.repairChanceStep === 1 ? 2 : 3
    this.addCallout(`PROCHAIN: ${this.repairChancePercent}%`, CANNON_X, 160, '#ca8a04', 1.05)
    return false
  }

  private updateAdaptiveSpeed(interceptY: number): void {
    if (!this.config.useFeedback) return
    const heightRatio = Math.max(0, Math.min(1, 1 - interceptY / GROUND_Y))
    this.recentHeights.push(heightRatio)
    if (this.recentHeights.length > 6) {
      this.recentHeights.shift()
    }
    if (this.recentHeights.length < 3) return
    const avg =
      this.recentHeights.reduce((sum, val) => sum + val, 0) / this.recentHeights.length
    if (avg > 0.72) {
      this.adaptiveMultiplier = Math.min(2.2, this.adaptiveMultiplier * 1.04)
    } else if (avg < 0.34) {
      this.adaptiveMultiplier = Math.max(0.65, this.adaptiveMultiplier * 0.96)
    }
  }

  submitAnswer(raw: string): SubmitAnswerResult {
    if (this.status !== 'playing') {
      return { matched: false, destroyedCount: 0, bonusTriggered: false, scoreGained: 0, combo: this.combo }
    }
    const trimmed = raw.trim()
    if (!trimmed || trimmed === '-') {
      return { matched: false, destroyedCount: 0, bonusTriggered: false, scoreGained: 0, combo: this.combo }
    }
    const parsed = Number.parseInt(trimmed, 10)
    if (!Number.isFinite(parsed) || String(parsed) !== trimmed.replace(/^\+/, '')) {
      return { matched: false, destroyedCount: 0, bonusTriggered: false, scoreGained: 0, combo: this.combo }
    }

    const matches = this.comets.filter((c) => c.question.answer === parsed)
    if (matches.length === 0) {
      this.combo = 0
      this.wrongAnswers += 1
      this.screenShake = Math.max(this.screenShake, 0.18)
      this.emitAudio('miss')
      this.addCallout('OUPS!', CANNON_X, CANNON_Y - 56, '#dc2626', 0.95)
      return { matched: false, destroyedCount: 0, bonusTriggered: false, scoreGained: 0, combo: 0 }
    }

    // Multi-kill: destroy ALL matching comets simultaneously
    const matchedIds = new Set(matches.map((m) => m.id))
    const lowest = matches.reduce((best, cur) => (cur.y > best.y ? cur : best), matches[0])
    this.cannonAngle = Math.atan2(lowest.y - CANNON_Y, lowest.x - CANNON_X)
    this.cannonRecoil = 1

    this.combo += matches.length
    if (this.combo > this.bestCombo) this.bestCombo = this.combo
    if (matches.length > 1) this.multiKills += 1

    this.correctAnswers += matches.length
    this.questionsAnswered += matches.length
    this.waveDestroyedCount += matches.length

    let scoreGained = 0
    let bonusTriggered = false
    const mult = this.comboMultiplier

    for (const comet of matches) {
      const basePoints = 50 + Math.round(this.currentBaseSpeed * 20)
      scoreGained += Math.round(basePoints * mult)
      this.lasers.push({
        id: `l-${++this.entitySeq}`,
        fromX: CANNON_X,
        fromY: CANNON_Y - 12,
        toX: comet.x,
        toY: comet.y,
        ttl: 0.22,
        maxTtl: 0.22,
        color: comet.question.isBonus ? '#ca8a04' : '#2563eb',
      })
      this.spawnExplosion(comet.x, comet.y, comet.accent, comet.question.isBonus ? 18 : 12)
      this.updateAdaptiveSpeed(comet.y)
      if (comet.question.isBonus) {
        bonusTriggered = true
        scoreGained += 100
      }
    }

    if (matches.length > 1) {
      scoreGained += (matches.length - 1) * 75
      this.addCallout(`MULTI ×${matches.length}!`, lowest.x, lowest.y - 24, '#ea580c', 1.25)
      this.emitAudio('multiKill', this.combo)
      if (bonusTriggered) {
        this.emitAudio('bonus', this.combo)
      }
    } else if (bonusTriggered) {
      this.addCallout('BONUS!', lowest.x, lowest.y - 24, '#ca8a04', 1.2)
      this.emitAudio('bonus', this.combo)
      this.emitAudio('explode', this.combo)
    } else {
      const labels = ['ZAP!', 'CRAC!', 'BOUM!']
      this.addCallout(pickRandom(labels, this.rng), lowest.x, lowest.y - 18, lowest.accent, 1)
      this.emitAudio('laser', this.combo)
      this.emitAudio('explode', this.combo)
    }

    this.score += scoreGained
    this.comets = this.comets.filter((c) => !matchedIds.has(c.id))

    if (bonusTriggered) {
      this.tryTriggerRepairCloud()
    }

    if (this.waveDestroyedCount >= this.questionsPerWave && this.config.allowSpeedup) {
      this.wave += 1
      this.waveDestroyedCount = 0
      this.emitAudio('levelUp')
      this.addCallout(`VAGUE ${this.wave}!`, CANNON_X, 110, '#2563eb', 1.2)
    }

    this.checkEndState()

    return {
      matched: true,
      destroyedCount: matches.length,
      bonusTriggered,
      scoreGained,
      combo: this.combo,
    }
  }

  private handleCometImpact(comet: CometEntity): void {
    this.questionsAnswered += 1
    this.combo = 0
    this.deck.requeueWrong(comet.question)
    if (this.config.useFeedback) {
      this.adaptiveMultiplier = Math.max(0.65, this.adaptiveMultiplier * 0.92)
    }

    let base = this.bases.find((b) => b.id === comet.targetBaseId)
    if (!base || base.state === 'destroyed') {
      base = this.survivingBases()[0]
    }
    if (!base) {
      this.status = 'lost'
      return
    }

    base.hitFlash = 0.4
    this.screenShake = Math.max(this.screenShake, 0.28)
    this.spawnExplosion(base.x, base.y - 14, '#dc2626', 16)

    if (base.state === 'shielded') {
      base.state = 'unshielded'
      this.emitAudio('shieldHit')
      this.addCallout('BOUCLIER!', base.x, base.y - 48, '#f97316', 1.05)
    } else {
      base.state = 'destroyed'
      this.emitAudio('baseDestroy')
      this.addCallout('PUPITRE KO!', base.x, base.y - 48, '#dc2626', 1.15)
    }
  }

  private updateRepairCloud(dt: number): void {
    const cloud = this.repairCloud
    if (!cloud) return
    const target = this.bases.find((b) => b.id === cloud.targetBaseId)
    if (!target) {
      this.repairCloud = null
      return
    }

    if (cloud.phase === 'approaching') {
      const dx = target.x - cloud.x
      const step = 280 * dt
      if (Math.abs(dx) <= step) {
        cloud.x = target.x
        cloud.phase = 'raining'
        cloud.timer = 0.9
        if (target.state === 'destroyed') {
          target.state = 'unshielded'
        } else if (target.state === 'unshielded') {
          target.state = 'shielded'
        }
        target.repairGlow = 1.0
        this.emitAudio('repair')
        this.addCallout('RÉPARÉ!', target.x, target.y - 54, '#16a34a', 1.1)
      } else {
        cloud.x += Math.sign(dx) * step
      }
    } else if (cloud.phase === 'raining') {
      cloud.timer -= dt
      if (cloud.timer <= 0) {
        cloud.phase = 'leaving'
      }
    } else {
      const exitDir = target.x < CANNON_X ? -1 : 1
      cloud.x += exitDir * 320 * dt
      if (cloud.x < -100 || cloud.x > PLAYFIELD_WIDTH + 100) {
        this.repairCloud = null
      }
    }
  }

  private checkEndState(): void {
    if (this.survivingBases().length === 0) {
      this.status = 'lost'
      this.emitAudio('lose')
      return
    }
    const deckRemaining = this.deck.remainingCount()
    if (deckRemaining === 0 && this.comets.length === 0) {
      this.status = 'won'
      this.emitAudio('win')
    }
  }

  step(rawDt: number): void {
    if (this.status !== 'playing') return
    const dt = Math.min(0.05, Math.max(0, rawDt))
    this.elapsed += dt

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt)
    }
    if (this.cannonRecoil > 0) {
      this.cannonRecoil = Math.max(0, this.cannonRecoil - dt * 5)
    }
    if (this.cannonRecoil <= 0.05 && this.comets.length > 0) {
      const lowest = this.comets.reduce((best, cur) => (cur.y > best.y ? cur : best), this.comets[0])
      const targetAngle = Math.atan2(lowest.y - CANNON_Y, lowest.x - CANNON_X)
      const diff = targetAngle - this.cannonAngle
      this.cannonAngle += diff * Math.min(1, dt * 6)
    }

    for (const base of this.bases) {
      if (base.hitFlash > 0) base.hitFlash = Math.max(0, base.hitFlash - dt)
      if (base.repairGlow > 0) base.repairGlow = Math.max(0, base.repairGlow - dt)
    }

    // Update lasers, particles, callouts
    this.lasers = this.lasers
      .map((l) => ({ ...l, ttl: l.ttl - dt }))
      .filter((l) => l.ttl > 0)

    this.particles = this.particles
      .map((p) => ({
        ...p,
        x: p.x + p.vx * dt,
        y: p.y + p.vy * dt,
        vy: p.vy + 180 * dt,
        ttl: p.ttl - dt,
      }))
      .filter((p) => p.ttl > 0)

    this.callouts = this.callouts
      .map((c) => ({ ...c, y: c.y - 36 * dt, ttl: c.ttl - dt }))
      .filter((c) => c.ttl > 0)

    this.updateRepairCloud(dt)

    // Move comets and detect ground impacts
    const survivingIds = new Set(this.survivingBases().map((b) => b.id))
    const nextComets: CometEntity[] = []
    for (const comet of this.comets) {
      // Redirect if target base was destroyed mid-flight
      if (!survivingIds.has(comet.targetBaseId) && survivingIds.size > 0) {
        const fallback = this.survivingBases()[0]
        if (fallback) {
          comet.targetBaseId = fallback.id
          const dx = fallback.x - comet.x
          const dy = Math.max(40, fallback.y - 18 - comet.y)
          const dist = Math.hypot(dx, dy) || 1
          const speed = Math.hypot(comet.vx, comet.vy)
          comet.vx = (dx / dist) * speed
          comet.vy = (dy / dist) * speed
        }
      }

      comet.x += comet.vx * dt
      comet.y += comet.vy * dt

      if (comet.y >= GROUND_Y - 22) {
        this.handleCometImpact(comet)
      } else {
        nextComets.push(comet)
      }
    }
    this.comets = nextComets

    // Spawn new comets on interval
    this.spawnTimer -= dt
    const spawnInterval = Math.max(0.75, 2.2 - this.currentBaseSpeed * 0.45)
    if (this.spawnTimer <= 0 && this.survivingBases().length > 0) {
      if (this.comets.length < this.currentMaxComets) {
        this.spawnComet()
      }
      this.spawnTimer = spawnInterval
    }

    this.checkEndState()
  }

  getStats(): CometGameStats {
    const totalAttempts = this.correctAnswers + this.wrongAnswers
    const accuracy =
      totalAttempts > 0 ? Math.round((this.correctAnswers / totalAttempts) * 100) : 100
    const basesRemaining = this.survivingBases().length
    const won = this.status === 'won'
    let starsEarned = 0
    if (won) {
      starsEarned = 1
      if (accuracy >= 80 && basesRemaining >= 2) starsEarned = 2
      if (accuracy >= 92 && basesRemaining === 4) starsEarned = 3
    }

    return {
      score: this.score,
      wave: this.wave,
      questionsAnswered: this.questionsAnswered,
      correctAnswers: this.correctAnswers,
      wrongAnswers: this.wrongAnswers,
      bestCombo: this.bestCombo,
      multiKills: this.multiKills,
      basesRemaining,
      accuracy,
      won,
      starsEarned,
    }
  }
}
