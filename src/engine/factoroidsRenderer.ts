import {
  FACTOR_HEIGHT,
  FACTOR_WIDTH,
  type AsteroidEntity,
  type FactoroidsSimulation,
} from './factoroidsSimulation'

const INK = '#18181b'

function drawNotebookClassroom(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = '#faf7f0'
  ctx.fillRect(0, 0, FACTOR_WIDTH, FACTOR_HEIGHT)

  ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)'
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 32; x < FACTOR_WIDTH; x += 32) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, FACTOR_HEIGHT)
  }
  for (let y = 32; y < FACTOR_HEIGHT; y += 32) {
    ctx.moveTo(0, y)
    ctx.lineTo(FACTOR_WIDTH, y)
  }
  ctx.stroke()

  ctx.strokeStyle = 'rgba(59, 130, 246, 0.16)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  for (let x = 96; x < FACTOR_WIDTH; x += 96) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, FACTOR_HEIGHT)
  }
  for (let y = 96; y < FACTOR_HEIGHT; y += 96) {
    ctx.moveTo(0, y)
    ctx.lineTo(FACTOR_WIDTH, y)
  }
  ctx.stroke()

  // Red notebook margin
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.3)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(56, 0)
  ctx.lineTo(56, FACTOR_HEIGHT)
  ctx.stroke()
}

function drawCrumpledPaperBall(
  ctx: CanvasRenderingContext2D,
  ast: AsteroidEntity,
  isTargeted: boolean,
): void {
  ctx.save()
  ctx.translate(ast.x, ast.y)

  // Hard ink shadow
  ctx.save()
  ctx.translate(3, 3)
  ctx.rotate(ast.rotation)
  ctx.fillStyle = INK
  ctx.beginPath()
  ast.vertices.forEach((mult, idx) => {
    const a = (Math.PI * 2 * idx) / ast.vertices.length
    const r = ast.radius * mult
    if (idx === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  })
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Crumpled paper body
  ctx.save()
  ctx.rotate(ast.rotation)
  ctx.fillStyle = isTargeted ? '#fef08a' : ast.color
  ctx.strokeStyle = isTargeted ? '#dc2626' : INK
  ctx.lineWidth = isTargeted ? 3.5 : 2.5
  ctx.beginPath()
  ast.vertices.forEach((mult, idx) => {
    const a = (Math.PI * 2 * idx) / ast.vertices.length
    const r = ast.radius * mult
    if (idx === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r)
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)
  })
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Crumple crease ink lines
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.3)'
  ctx.lineWidth = 1.4
  ctx.beginPath()
  ctx.moveTo(-ast.radius * 0.45, -ast.radius * 0.25)
  ctx.lineTo(-ast.radius * 0.1, ast.radius * 0.1)
  ctx.lineTo(ast.radius * 0.4, -ast.radius * 0.18)
  ctx.moveTo(-ast.radius * 0.2, ast.radius * 0.42)
  ctx.lineTo(ast.radius * 0.25, ast.radius * 0.22)
  ctx.stroke()
  ctx.restore()

  // Upright readable number/fraction badge
  ctx.fillStyle = '#fffdf8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.8
  const label =
    ast.value !== undefined ? String(ast.value) : `${ast.num ?? 1}/${ast.den ?? 1}`
  const pillW = Math.max(36, label.length * 12 + 14)
  ctx.beginPath()
  ctx.roundRect(-pillW / 2, -14, pillW, 28, 8)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = INK
  ctx.font = '800 17px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(label, 0, 1)

  if (isTargeted) {
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 2.2
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    ctx.arc(0, 0, ast.radius + 9, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.restore()
}

export function renderFactoroidsSimulation(
  ctx: CanvasRenderingContext2D,
  sim: FactoroidsSimulation,
  reducedMotion = false,
): void {
  ctx.save()

  if (!reducedMotion && sim.screenShake > 0) {
    const mag = sim.screenShake * 16
    ctx.translate(Math.sin(sim.elapsed * 80) * mag, Math.cos(sim.elapsed * 85) * mag * 0.6)
  }

  drawNotebookClassroom(ctx)

  const targeted = sim.findTargetedAsteroid()

  // Aiming guide ray from player paper-compass plane
  ctx.save()
  ctx.strokeStyle = targeted ? 'rgba(220, 38, 38, 0.48)' : 'rgba(24, 24, 27, 0.2)'
  ctx.lineWidth = 2
  ctx.setLineDash([6, 6])
  ctx.beginPath()
  ctx.moveTo(sim.ship.x, sim.ship.y)
  if (targeted) {
    ctx.lineTo(targeted.x, targeted.y)
  } else {
    ctx.lineTo(
      sim.ship.x + Math.cos(sim.ship.angle) * 320,
      sim.ship.y + Math.sin(sim.ship.angle) * 320,
    )
  }
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()

  // Chalk lasers
  for (const laser of sim.lasers) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, laser.ttl / laser.maxTtl)
    ctx.strokeStyle = INK
    ctx.lineWidth = 6
    ctx.beginPath()
    ctx.moveTo(laser.fromX, laser.fromY)
    ctx.lineTo(laser.toX, laser.toY)
    ctx.stroke()
    ctx.strokeStyle = laser.color
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(laser.fromX, laser.fromY)
    ctx.lineTo(laser.toX, laser.toY)
    ctx.stroke()
    ctx.restore()
  }

  // Crumpled paper balls
  for (const ast of sim.asteroids) {
    drawCrumpledPaperBall(ctx, ast, targeted?.id === ast.id)
  }

  // Player origami compass-plane
  const blinkHidden =
    !reducedMotion && sim.ship.invulnTimer > 0 && Math.floor(sim.ship.invulnTimer * 6) % 2 === 1
  if (!blinkHidden) {
    ctx.save()
    ctx.translate(sim.ship.x, sim.ship.y)
    ctx.rotate(sim.ship.angle)

    if (sim.ship.thrusting) {
      ctx.fillStyle = '#f97316'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(-14, -7)
      ctx.lineTo(-28, 0)
      ctx.lineTo(-14, 7)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
    }

    // Shadow
    ctx.fillStyle = INK
    ctx.beginPath()
    ctx.moveTo(24 + 3, 0 + 3)
    ctx.lineTo(-16 + 3, -15 + 3)
    ctx.lineTo(-9 + 3, 0 + 3)
    ctx.lineTo(-16 + 3, 15 + 3)
    ctx.closePath()
    ctx.fill()

    // Upper wing
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.6
    ctx.beginPath()
    ctx.moveTo(24, 0)
    ctx.lineTo(-16, -15)
    ctx.lineTo(-9, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Lower wing
    ctx.fillStyle = '#dbeafe'
    ctx.beginPath()
    ctx.moveTo(24, 0)
    ctx.lineTo(-9, 0)
    ctx.lineTo(-16, 15)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()

    // Center stripe
    ctx.fillStyle = '#2563eb'
    ctx.beginPath()
    ctx.moveTo(18, 0)
    ctx.lineTo(-8, -3.5)
    ctx.lineTo(-8, 3.5)
    ctx.closePath()
    ctx.fill()

    ctx.restore()
  }

  // Particles
  for (const p of sim.particles) {
    ctx.save()
    ctx.globalAlpha = Math.max(0, p.ttl / p.maxTtl)
    ctx.fillStyle = p.color
    ctx.strokeStyle = INK
    ctx.lineWidth = 1.5
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    ctx.strokeRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size)
    ctx.restore()
  }

  // Callouts
  for (const c of sim.callouts) {
    ctx.save()
    ctx.globalAlpha = Math.min(1, (c.ttl / c.maxTtl) * 1.4)
    ctx.font = '700 18px "Fredoka", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#fffdf8'
    ctx.strokeText(c.text, c.x, c.y)
    ctx.fillStyle = c.color
    ctx.fillText(c.text, c.x, c.y)
    ctx.restore()
  }

  ctx.restore()
}
