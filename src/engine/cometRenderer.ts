import {
  CANNON_X,
  CANNON_Y,
  GROUND_Y,
  PLAYFIELD_HEIGHT,
  PLAYFIELD_WIDTH,
  type BaseStation,
  type CometEntity,
  type CometSimulation,
} from './cometSimulation'

const INK = '#18181b'

const CONSTELLATION_STARS = [
  { x: 130, y: 84, r: 2.5 },
  { x: 182, y: 120, r: 2 },
  { x: 245, y: 76, r: 3 },
  { x: 310, y: 112, r: 2 },
  { x: 640, y: 74, r: 2.5 },
  { x: 705, y: 108, r: 3 },
  { x: 765, y: 66, r: 2 },
  { x: 830, y: 124, r: 2.5 },
  { x: 465, y: 62, r: 2 },
  { x: 525, y: 92, r: 2.5 },
]

function drawSketchBackground(ctx: CanvasRenderingContext2D): void {
  // Paper cream base
  ctx.fillStyle = '#faf7f0'
  ctx.fillRect(0, 0, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT)

  // Seyès minor horizontal lines (every 24px)
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let y = 24; y < GROUND_Y; y += 24) {
    ctx.moveTo(0, y)
    ctx.lineTo(PLAYFIELD_WIDTH, y)
  }
  ctx.stroke()

  // Seyès major grid (96px)
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.16)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  for (let x = 96; x < PLAYFIELD_WIDTH; x += 96) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, GROUND_Y)
  }
  for (let y = 96; y < GROUND_Y; y += 96) {
    ctx.moveTo(0, y)
    ctx.lineTo(PLAYFIELD_WIDTH, y)
  }
  ctx.stroke()

  // Notebook red margin line
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.35)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(58, 0)
  ctx.lineTo(58, GROUND_Y)
  ctx.stroke()

  // Ink constellations & sketch Saturn
  ctx.save()
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.16)'
  ctx.setLineDash([4, 5])
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(130, 84)
  ctx.lineTo(182, 120)
  ctx.lineTo(245, 76)
  ctx.lineTo(310, 112)
  ctx.moveTo(640, 74)
  ctx.lineTo(705, 108)
  ctx.lineTo(765, 66)
  ctx.lineTo(830, 124)
  ctx.stroke()
  ctx.setLineDash([])

  for (const s of CONSTELLATION_STARS) {
    ctx.fillStyle = 'rgba(24, 24, 27, 0.22)'
    ctx.beginPath()
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2)
    ctx.fill()
  }

  // Faint ringed planet doodle top-right
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.16)'
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(872, 86, 18, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.ellipse(872, 86, 32, 8, -0.25, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

function drawGroundRuler(ctx: CanvasRenderingContext2D): void {
  // Wooden/cream ruler floor
  ctx.fillStyle = '#fde68a'
  ctx.fillRect(0, GROUND_Y, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT - GROUND_Y)

  // Bold ink top border
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(PLAYFIELD_WIDTH, GROUND_Y)
  ctx.stroke()

  // Ruler graduation ticks
  ctx.strokeStyle = INK
  ctx.fillStyle = INK
  ctx.font = '700 11px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (let x = 20, step = 0; x <= PLAYFIELD_WIDTH - 20; x += 20, step++) {
    const isMajor = step % 4 === 0
    const tickH = isMajor ? 16 : 9
    ctx.lineWidth = isMajor ? 2 : 1.2
    ctx.beginPath()
    ctx.moveTo(x, GROUND_Y)
    ctx.lineTo(x, GROUND_Y + tickH)
    ctx.stroke()
    if (isMajor) {
      ctx.fillText(String(step / 4), x, GROUND_Y + 20)
    }
  }
}

function drawBaseStation(ctx: CanvasRenderingContext2D, base: BaseStation): void {
  ctx.save()
  ctx.translate(base.x, base.y)

  if (base.state === 'destroyed') {
    // Sketch rubble
    ctx.fillStyle = '#d4d4d8'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-36, 6)
    ctx.lineTo(-22, -10)
    ctx.lineTo(-4, -2)
    ctx.lineTo(12, -14)
    ctx.lineTo(36, 6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    return
  }

  // Hard comic shadow
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.roundRect(-38 + 4, -30 + 4, 76, 36, [28, 28, 6, 6])
  ctx.fill()

  // Desk-igloo dome body
  ctx.fillStyle = base.hitFlash > 0 ? '#fecaca' : base.repairGlow > 0 ? '#bbf7d0' : '#fffdf8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(-38, -30, 76, 36, [28, 28, 6, 6])
  ctx.fill()
  ctx.stroke()

  // Igloo window / desk band
  ctx.fillStyle = base.state === 'shielded' ? '#2563eb' : '#f97316'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.roundRect(-16, -18, 32, 14, 6)
  ctx.fill()
  ctx.stroke()

  // Cracks when unshielded
  if (base.state === 'unshielded') {
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-26, -24)
    ctx.lineTo(-18, -14)
    ctx.lineTo(-24, -6)
    ctx.moveTo(22, -22)
    ctx.lineTo(16, -10)
    ctx.stroke()
  }

  // Chalk shield arc when shielded
  if (base.state === 'shielded') {
    ctx.strokeStyle = '#2563eb'
    ctx.lineWidth = 3
    ctx.setLineDash([7, 5])
    ctx.beginPath()
    ctx.arc(0, -4, 48, Math.PI * 1.08, Math.PI * -0.08)
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.restore()
}

function drawCannon(ctx: CanvasRenderingContext2D, angle: number): void {
  ctx.save()
  ctx.translate(CANNON_X, CANNON_Y)

  // Turret shadow + barrel
  ctx.save()
  ctx.rotate(angle)
  ctx.fillStyle = INK
  ctx.fillRect(0 + 3, -8 + 3, 44, 16)
  ctx.fillStyle = '#facc15'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(0, -8, 44, 16, 4)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Base pedestal
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(3, -1, 24, Math.PI, 0)
  ctx.fill()

  ctx.fillStyle = '#2563eb'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, -4, 24, Math.PI, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Compass hinge rivet
  ctx.fillStyle = '#fffdf8'
  ctx.beginPath()
  ctx.arc(0, -12, 6, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

function drawComet(ctx: CanvasRenderingContext2D, comet: CometEntity): void {
  ctx.save()
  ctx.translate(comet.x, comet.y)

  // Hatched comic flame tail pointing along tailAngle
  const tailLen = comet.question.isBonus ? 52 : 42
  const tx = Math.cos(comet.tailAngle) * tailLen
  const ty = Math.sin(comet.tailAngle) * tailLen
  const perpX = -Math.sin(comet.tailAngle) * 14
  const perpY = Math.cos(comet.tailAngle) * 14

  ctx.fillStyle = comet.question.isBonus ? '#fde047' : '#fed7aa'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(perpX * 0.7, perpY * 0.7)
  ctx.lineTo(tx, ty)
  ctx.lineTo(-perpX * 0.7, -perpY * 0.7)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Capsule width adapted to prompt length
  const textLen = comet.question.prompt.length
  const boxW = Math.max(82, textLen * 13 + 26)
  const boxH = 42

  // Bonus crown/star badge
  if (comet.question.isBonus) {
    ctx.fillStyle = '#facc15'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, -boxH / 2 - 6, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = INK
    ctx.font = '800 11px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('★', 0, -boxH / 2 - 5)
  }

  // Hard shadow
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.roundRect(-boxW / 2 + 3, -boxH / 2 + 3, boxW, boxH, 12)
  ctx.fill()

  // Comet badge body
  ctx.fillStyle = comet.color
  ctx.strokeStyle = comet.question.isBonus ? '#ca8a04' : INK
  ctx.lineWidth = comet.question.isBonus ? 3 : 2.5
  ctx.beginPath()
  ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 12)
  ctx.fill()
  ctx.stroke()

  // Left operation accent stripe
  ctx.fillStyle = comet.accent
  ctx.beginPath()
  ctx.roundRect(-boxW / 2 + 2, -boxH / 2 + 2, 8, boxH - 4, [10, 0, 0, 10])
  ctx.fill()

  // Equation text
  ctx.fillStyle = INK
  ctx.font = '800 18px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(comet.question.prompt, 3, 1)

  ctx.restore()
}

export function renderCometSimulation(
  ctx: CanvasRenderingContext2D,
  sim: CometSimulation,
  reducedMotion = false,
): void {
  ctx.save()

  if (!reducedMotion && sim.screenShake > 0) {
    const mag = sim.screenShake * 18
    const ox = Math.sin(sim.elapsed * 75) * mag
    const oy = Math.cos(sim.elapsed * 90) * mag * 0.6
    ctx.translate(ox, oy)
  }

  drawSketchBackground(ctx)
  drawGroundRuler(ctx)

  // Laser beams behind comets
  for (const laser of sim.lasers) {
    const alpha = Math.max(0, laser.ttl / laser.maxTtl)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.strokeStyle = INK
    ctx.lineWidth = 7
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.moveTo(laser.fromX, laser.fromY)
    ctx.lineTo(laser.toX, laser.toY)
    ctx.stroke()

    ctx.strokeStyle = laser.color
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(laser.fromX, laser.fromY)
    ctx.lineTo(laser.toX, laser.toY)
    ctx.stroke()
    ctx.restore()
  }

  for (const base of sim.bases) {
    drawBaseStation(ctx, base)
  }

  drawCannon(ctx, sim.cannonAngle)

  for (const comet of sim.comets) {
    drawComet(ctx, comet)
  }

  // Repair cloud
  if (sim.repairCloud) {
    const c = sim.repairCloud
    ctx.save()
    ctx.translate(c.x, c.y)
    if (c.phase === 'raining') {
      ctx.strokeStyle = '#16a34a'
      ctx.lineWidth = 2.5
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath()
        ctx.moveTo(i * 12, 24)
        ctx.lineTo(i * 12 - 4, 48)
        ctx.stroke()
      }
    }
    ctx.fillStyle = '#fffdf8'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.8
    ctx.beginPath()
    ctx.arc(-20, 4, 18, 0, Math.PI * 2)
    ctx.arc(0, -6, 22, 0, Math.PI * 2)
    ctx.arc(22, 4, 17, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#16a34a'
    ctx.font = '800 14px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('+♥', 1, 1)
    ctx.restore()
  }

  // Particles
  for (const p of sim.particles) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl)
    ctx.fillStyle = p.color
    ctx.strokeStyle = INK
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.rect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Comic callouts
  for (const callout of sim.callouts) {
    const alpha = Math.min(1, (callout.ttl / callout.maxTtl) * 1.4)
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.translate(callout.x, callout.y)
    ctx.scale(callout.scale, callout.scale)
    ctx.font = '700 20px "Fredoka", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#fffdf8'
    ctx.strokeText(callout.text, 0, 0)
    ctx.fillStyle = callout.color
    ctx.fillText(callout.text, 0, 0)
    ctx.restore()
  }

  ctx.restore()
}
