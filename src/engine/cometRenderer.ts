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

function drawClassroomNotebookBackground(ctx: CanvasRenderingContext2D): void {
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
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.15)'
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
  ctx.strokeStyle = 'rgba(220, 38, 38, 0.34)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(58, 0)
  ctx.lineTo(58, GROUND_Y)
  ctx.stroke()

  // Notebook spiral binder holes & rings along left edge
  for (let y = 28; y < GROUND_Y - 12; y += 36) {
    ctx.fillStyle = '#d4d4d8'
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.45)'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.arc(22, y, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()

    ctx.strokeStyle = 'rgba(24, 24, 27, 0.55)'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(11, y, 10, -Math.PI * 0.45, Math.PI * 0.45)
    ctx.stroke()
  }

  // Subtle geometry sketchbook doodles (set square + protractor)
  ctx.save()
  ctx.strokeStyle = 'rgba(24, 24, 27, 0.09)'
  ctx.lineWidth = 1.6
  // Set square top-left
  ctx.beginPath()
  ctx.moveTo(110, 56)
  ctx.lineTo(186, 56)
  ctx.lineTo(110, 128)
  ctx.closePath()
  ctx.stroke()
  // Protractor top-right
  ctx.beginPath()
  ctx.arc(854, 96, 36, Math.PI, 0)
  ctx.closePath()
  ctx.stroke()
  ctx.restore()
}

function drawClassroomFloorAndRuler(ctx: CanvasRenderingContext2D): void {
  // Warm wood floor strip
  ctx.fillStyle = '#e7c68a'
  ctx.fillRect(0, GROUND_Y, PLAYFIELD_WIDTH, PLAYFIELD_HEIGHT - GROUND_Y)

  // Graduated school ruler rim along ground line
  ctx.fillStyle = '#fde68a'
  ctx.fillRect(0, GROUND_Y, PLAYFIELD_WIDTH, 22)

  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(PLAYFIELD_WIDTH, GROUND_Y)
  ctx.stroke()

  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y + 22)
  ctx.lineTo(PLAYFIELD_WIDTH, GROUND_Y + 22)
  ctx.stroke()

  // Ruler graduation ticks
  ctx.strokeStyle = INK
  ctx.fillStyle = INK
  ctx.font = '700 10px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  for (let x = 20, step = 0; x <= PLAYFIELD_WIDTH - 20; x += 20, step++) {
    const isMajor = step % 4 === 0
    const tickH = isMajor ? 14 : 7
    ctx.lineWidth = isMajor ? 1.8 : 1.1
    ctx.beginPath()
    ctx.moveTo(x, GROUND_Y)
    ctx.lineTo(x, GROUND_Y + tickH)
    ctx.stroke()
    if (isMajor) {
      ctx.fillText(String(step / 4), x, GROUND_Y + 26)
    }
  }
}

function drawStudentDesk(ctx: CanvasRenderingContext2D, base: BaseStation): void {
  ctx.save()
  ctx.translate(base.x, base.y)

  if (base.state === 'destroyed') {
    // Collapsed wooden desk planks & scattered sheets
    ctx.fillStyle = '#b45309'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.4
    ctx.save()
    ctx.translate(-12, 0)
    ctx.rotate(-0.18)
    ctx.fillRect(-26, -6, 46, 10)
    ctx.strokeRect(-26, -6, 46, 10)
    ctx.restore()

    ctx.fillStyle = '#f59e0b'
    ctx.save()
    ctx.translate(14, 1)
    ctx.rotate(0.22)
    ctx.fillRect(-22, -6, 44, 10)
    ctx.strokeRect(-22, -6, 44, 10)
    ctx.restore()

    // Loose crumpled page
    ctx.fillStyle = '#fffdf8'
    ctx.beginPath()
    ctx.arc(0, -10, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    return
  }

  // Desk floor shadow
  ctx.fillStyle = 'rgba(24, 24, 27, 0.2)'
  ctx.beginPath()
  ctx.ellipse(3, 8, 44, 7, 0, 0, Math.PI * 2)
  ctx.fill()

  // Steel desk legs
  ctx.fillStyle = '#71717a'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.4
  ctx.fillRect(-34, -14, 8, 22)
  ctx.strokeRect(-34, -14, 8, 22)
  ctx.fillRect(26, -14, 8, 22)
  ctx.strokeRect(26, -14, 8, 22)

  // Under-desk book shelf
  ctx.fillStyle = '#92400e'
  ctx.fillRect(-30, -16, 60, 7)
  ctx.strokeRect(-30, -16, 60, 7)

  // Perspective wooden desktop
  const topColor =
    base.hitFlash > 0 ? '#fecaca' : base.repairGlow > 0 ? '#bbf7d0' : '#f59e0b'
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.moveTo(-42 + 3, -34 + 3)
  ctx.lineTo(42 + 3, -34 + 3)
  ctx.lineTo(46 + 3, -18 + 3)
  ctx.lineTo(-46 + 3, -18 + 3)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = topColor
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.6
  ctx.beginPath()
  ctx.moveTo(-42, -34)
  ctx.lineTo(42, -34)
  ctx.lineTo(46, -18)
  ctx.lineTo(-46, -18)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Front wooden edge
  ctx.fillStyle = '#d97706'
  ctx.fillRect(-46, -18, 92, 6)
  ctx.strokeRect(-46, -18, 92, 6)

  // Open student notebook on desk
  ctx.fillStyle = '#fffdf8'
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.roundRect(-24, -32, 32, 12, 2)
  ctx.fill()
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(-8, -32)
  ctx.lineTo(-8, -20)
  ctx.stroke()

  // Colored pencil case ("trousse")
  ctx.save()
  if (base.state === 'unshielded') {
    ctx.translate(20, -27)
    ctx.rotate(0.24)
  } else {
    ctx.translate(20, -28)
  }
  ctx.fillStyle = base.state === 'shielded' ? '#2563eb' : '#ef4444'
  ctx.strokeStyle = INK
  ctx.lineWidth = 1.8
  ctx.beginPath()
  ctx.roundRect(-11, -5, 22, 9, 4)
  ctx.fill()
  ctx.stroke()
  ctx.restore()

  // Cracks when unshielded
  if (base.state === 'unshielded') {
    ctx.strokeStyle = '#dc2626'
    ctx.lineWidth = 2.2
    ctx.beginPath()
    ctx.moveTo(-30, -32)
    ctx.lineTo(-22, -25)
    ctx.lineTo(-28, -20)
    ctx.moveTo(32, -31)
    ctx.lineTo(24, -22)
    ctx.stroke()
  }

  // Glowing chalk bubble shield when shielded
  if (base.state === 'shielded') {
    ctx.save()
    ctx.fillStyle = 'rgba(37, 99, 235, 0.13)'
    ctx.beginPath()
    ctx.arc(0, -10, 52, Math.PI * 1.06, Math.PI * -0.06)
    ctx.closePath()
    ctx.fill()

    ctx.strokeStyle = '#2563eb'
    ctx.lineWidth = 3
    ctx.setLineDash([8, 5])
    ctx.beginPath()
    ctx.arc(0, -10, 52, Math.PI * 1.06, Math.PI * -0.06)
    ctx.stroke()
    ctx.setLineDash([])

    // Crisp comic shine arc
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)'
    ctx.lineWidth = 2.6
    ctx.lineCap = 'round'
    ctx.beginPath()
    ctx.arc(0, -10, 44, Math.PI * 1.18, Math.PI * 1.38)
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()
}

function drawChalkTower(ctx: CanvasRenderingContext2D, sim: CometSimulation): void {
  // Subtle aiming guide toward the lowest active paper plane
  if (sim.comets.length > 0) {
    const lowest = sim.comets.reduce((best, cur) => (cur.y > best.y ? cur : best), sim.comets[0])
    ctx.save()
    ctx.strokeStyle = 'rgba(37, 99, 235, 0.25)'
    ctx.lineWidth = 1.8
    ctx.setLineDash([5, 6])
    ctx.beginPath()
    ctx.moveTo(CANNON_X, CANNON_Y - 12)
    ctx.lineTo(lowest.x, lowest.y)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  ctx.save()
  ctx.translate(CANNON_X, CANNON_Y)

  const recoilOffset = sim.cannonRecoil * 10

  // Rotating chalk-launcher barrel
  ctx.save()
  ctx.translate(0, -10)
  ctx.rotate(sim.cannonAngle)
  ctx.translate(-recoilOffset, 0)

  // Shadow
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.roundRect(0 + 3, -10 + 3, 50, 20, 5)
  ctx.fill()

  // Main barrel body (yellow pencil/compass style)
  ctx.fillStyle = '#facc15'
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.8
  ctx.beginPath()
  ctx.roundRect(0, -10, 50, 20, 5)
  ctx.fill()
  ctx.stroke()

  // White chalk tip at muzzle
  ctx.fillStyle = '#ffffff'
  ctx.beginPath()
  ctx.roundRect(38, -8, 12, 16, [0, 4, 4, 0])
  ctx.fill()
  ctx.stroke()

  // Center stripe
  ctx.fillStyle = '#ea580c'
  ctx.fillRect(12, -3, 22, 6)
  ctx.restore()

  // Wooden/brass compass base pedestal
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(3, 1, 28, Math.PI, 0)
  ctx.fill()

  ctx.fillStyle = '#2563eb'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(0, -2, 28, Math.PI, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Compass hinge nut
  ctx.fillStyle = '#fffdf8'
  ctx.beginPath()
  ctx.arc(0, -12, 8, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.arc(0, -12, 3, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawPaperPlane(ctx: CanvasRenderingContext2D, comet: CometEntity): void {
  const flightAngle = Math.atan2(comet.vy, comet.vx)
  const isBonus = comet.question.isBonus

  ctx.save()
  ctx.translate(comet.x, comet.y)

  // Dashed paper-flight trail behind the plane
  ctx.save()
  ctx.strokeStyle = isBonus ? '#ca8a04' : 'rgba(24, 24, 27, 0.35)'
  ctx.lineWidth = 2
  ctx.setLineDash([4, 5])
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.lineTo(Math.cos(comet.tailAngle) * 46, Math.sin(comet.tailAngle) * 46)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.restore()

  // 3D folded origami paper plane oriented along flightAngle
  ctx.save()
  ctx.rotate(flightAngle)

  // Drop shadow
  ctx.fillStyle = 'rgba(24, 24, 27, 0.25)'
  ctx.beginPath()
  ctx.moveTo(26, 4)
  ctx.lineTo(-18, -16)
  ctx.lineTo(-11, 4)
  ctx.lineTo(-18, 22)
  ctx.closePath()
  ctx.fill()

  // Upper wing (white or golden paper)
  ctx.fillStyle = isBonus ? '#fef08a' : '#ffffff'
  ctx.strokeStyle = isBonus ? '#ca8a04' : INK
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.moveTo(24, 0)
  ctx.lineTo(-20, -18)
  ctx.lineTo(-12, 0)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Lower shaded wing
  ctx.fillStyle = isBonus ? '#fde047' : '#e2e8f0'
  ctx.beginPath()
  ctx.moveTo(24, 0)
  ctx.lineTo(-12, 0)
  ctx.lineTo(-20, 18)
  ctx.closePath()
  ctx.fill()
  ctx.stroke()

  // Center fold crease & colored operation stripe
  ctx.fillStyle = comet.accent
  ctx.beginPath()
  ctx.moveTo(20, 0)
  ctx.lineTo(-10, -4)
  ctx.lineTo(-10, 4)
  ctx.closePath()
  ctx.fill()
  ctx.restore()

  // Bonus golden star badge above plane
  if (isBonus) {
    ctx.fillStyle = '#facc15'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(0, -40, 9, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = INK
    ctx.font = '800 11px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('★', 0, -39)
  }

  // Upright crisp equation badge centered over/under the paper plane
  const textLen = comet.question.prompt.length
  const boxW = Math.max(82, textLen * 12.5 + 26)
  const boxH = 34
  const badgeY = -18

  ctx.fillStyle = INK
  ctx.beginPath()
  ctx.roundRect(-boxW / 2 + 3, badgeY - boxH / 2 + 3, boxW, boxH, 10)
  ctx.fill()

  ctx.fillStyle = isBonus ? '#fef9c3' : comet.color
  ctx.strokeStyle = isBonus ? '#ca8a04' : INK
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.roundRect(-boxW / 2, badgeY - boxH / 2, boxW, boxH, 10)
  ctx.fill()
  ctx.stroke()

  // Operation color tab
  ctx.fillStyle = comet.accent
  ctx.beginPath()
  ctx.roundRect(-boxW / 2 + 2, badgeY - boxH / 2 + 2, 7, boxH - 4, [8, 0, 0, 8])
  ctx.fill()

  ctx.fillStyle = INK
  ctx.font = '800 18px "JetBrains Mono", monospace'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(comet.question.prompt, 3, badgeY + 1)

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

  drawClassroomNotebookBackground(ctx)
  drawClassroomFloorAndRuler(ctx)

  // Chalk laser beams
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
    drawStudentDesk(ctx, base)
  }

  drawChalkTower(ctx, sim)

  for (const comet of sim.comets) {
    drawPaperPlane(ctx, comet)
  }

  // Repair cloud dropping pink/blue school erasers
  if (sim.repairCloud) {
    const c = sim.repairCloud
    ctx.save()
    ctx.translate(c.x, c.y)
    if (c.phase === 'raining') {
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#f472b6' : '#60a5fa'
        ctx.strokeStyle = INK
        ctx.lineWidth = 1.4
        ctx.fillRect(i * 12 - 3, 28 + (Math.abs(i) % 2) * 8, 7, 10)
        ctx.strokeRect(i * 12 - 3, 28 + (Math.abs(i) % 2) * 8, 7, 10)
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

  // Paper confetti particles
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
