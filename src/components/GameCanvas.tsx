import { useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { TOWER_FAMILIES } from '../data'
import type { TowerFamilyId } from '../data'
import { countTerms, formatAst } from '../engine'
import type { EffectInstance, EnemyInstance, GameState, ProjectileInstance } from '../engine/simulation'
import type { Point } from '../data'

export interface GameCanvasProps {
  state: GameState
  placementFamily: TowerFamilyId | null
  placementPosition: Point | null
  placementValid: boolean | null
  selectedTowerId: number | null
  ariaLabel: string
  onBoardClick(point: Point): void
  onBoardHover?(point: Point): void
}

const WIDTH = 1000
const HEIGHT = 600

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  ctx.beginPath()
  ctx.roundRect(x, y, width, height, radius)
}

function drawPaperGrid(ctx: CanvasRenderingContext2D, color: string, size: number): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = 1
  ctx.beginPath()
  for (let x = 0; x <= WIDTH; x += size) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, HEIGHT)
  }
  for (let y = 0; y <= HEIGHT; y += size) {
    ctx.moveTo(0, y)
    ctx.lineTo(WIDTH, y)
  }
  ctx.stroke()
  ctx.restore()
}

function drawBackground(ctx: CanvasRenderingContext2D, themeId: GameState['map']['themeId']): void {
  ctx.fillStyle = '#faf7f0'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  switch (themeId) {
    case 'seyes-notebook':
      ctx.fillStyle = '#fffdf4'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      drawPaperGrid(ctx, 'rgba(70, 142, 190, 0.22)', 20)
      drawPaperGrid(ctx, 'rgba(70, 142, 190, 0.10)', 40)
      ctx.fillStyle = 'rgba(224, 94, 94, 0.30)'
      ctx.fillRect(64, 0, 3, HEIGHT)
      break
    case 'chalkboard':
      ctx.fillStyle = '#26483d'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'
      ctx.lineWidth = 2
      for (let y = 80; y < HEIGHT; y += 100) {
        ctx.beginPath()
        ctx.moveTo(20, y)
        ctx.lineTo(WIDTH - 20, y + 8)
        ctx.stroke()
      }
      ctx.strokeStyle = '#b6c0a4'
      ctx.lineWidth = 7
      ctx.strokeRect(28, 28, WIDTH - 56, HEIGHT - 56)
      break
    case 'school-desk':
      ctx.fillStyle = '#d8a864'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.strokeStyle = 'rgba(113, 67, 30, 0.22)'
      ctx.lineWidth = 3
      for (let y = 50; y < HEIGHT; y += 68) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.bezierCurveTo(300, y - 18, 650, y + 20, WIDTH, y)
        ctx.stroke()
      }
      break
    case 'classroom':
      ctx.fillStyle = '#f1ead8'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.fillStyle = '#89aeca'
      ctx.fillRect(0, 0, WIDTH, 80)
      ctx.fillStyle = '#d8c9a7'
      for (let x = 40; x < WIDTH; x += 180) {
        roundedRect(ctx, x, 100, 110, 55, 8)
        ctx.fill()
      }
      break
    case 'playground':
      ctx.fillStyle = '#d2c5a6'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.strokeStyle = 'rgba(56, 87, 99, 0.20)'
      ctx.lineWidth = 4
      ctx.strokeRect(30, 30, WIDTH - 60, HEIGHT - 60)
      ctx.beginPath()
      ctx.arc(WIDTH / 2, HEIGHT / 2, 110, 0, Math.PI * 2)
      ctx.stroke()
      break
    case 'cafeteria-tiles':
      ctx.fillStyle = '#f4efe2'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      drawPaperGrid(ctx, '#a8b9aa', 50)
      ctx.fillStyle = 'rgba(226, 169, 37, 0.08)'
      for (let y = 0; y < HEIGHT; y += 100) {
        for (let x = (y / 100) % 2 === 0 ? 0 : 50; x < WIDTH; x += 100) {
          ctx.fillRect(x, y, 50, 50)
        }
      }
      break
    case 'library-shelves':
      ctx.fillStyle = '#eee3cd'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.fillStyle = '#835d3d'
      for (let y = 40; y < HEIGHT; y += 145) {
        ctx.fillRect(0, y - 10, WIDTH, 12)
      }
      break
    case 'science-lab':
      ctx.fillStyle = '#edf4ef'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.fillStyle = '#b7cfc4'
      ctx.fillRect(0, 50, WIDTH, 42)
      ctx.fillRect(0, 508, WIDTH, 42)
      ctx.fillStyle = '#8ba99d'
      for (let x = 35; x < WIDTH; x += 120) {
        ctx.fillRect(x, 58, 18, 26)
      }
      break
    case 'gymnasium-court':
      ctx.fillStyle = '#dfbd83'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      ctx.strokeStyle = '#f8f1dd'
      ctx.lineWidth = 6
      ctx.strokeRect(36, 36, WIDTH - 72, HEIGHT - 72)
      ctx.beginPath()
      ctx.moveTo(WIDTH / 2, 36)
      ctx.lineTo(WIDTH / 2, HEIGHT - 36)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(WIDTH / 2, HEIGHT / 2, 95, 0, Math.PI * 2)
      ctx.stroke()
      break
    case 'exam-paper':
      ctx.fillStyle = '#fffef8'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      drawPaperGrid(ctx, 'rgba(75, 128, 170, 0.13)', 25)
      ctx.fillStyle = 'rgba(224, 94, 94, 0.24)'
      ctx.fillRect(70, 0, 3, HEIGHT)
      break
    default:
      ctx.fillStyle = '#fffaf0'
      ctx.fillRect(0, 0, WIDTH, HEIGHT)
      drawPaperGrid(ctx, 'rgba(89, 122, 152, 0.10)', 25)
      break
  }
}

function drawPath(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  if (points.length < 2) return
  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length; i += 1) ctx.lineTo(points[i].x, points[i].y)
  ctx.strokeStyle = '#252523'
  ctx.lineWidth = 74
  ctx.stroke()
  ctx.strokeStyle = '#d8b875'
  ctx.lineWidth = 62
  ctx.stroke()
  ctx.setLineDash([18, 14])
  ctx.strokeStyle = 'rgba(255, 253, 242, 0.88)'
  ctx.lineWidth = 5
  ctx.stroke()
  ctx.restore()
}

function drawObstacles(ctx: CanvasRenderingContext2D, state: GameState): void {
  for (const obstacle of state.map.obstacles) {
    ctx.save()
    ctx.fillStyle = 'rgba(37, 37, 35, 0.16)'
    ctx.fillRect(obstacle.x + 5, obstacle.y + 7, obstacle.width, obstacle.height)
    ctx.fillStyle = '#f4ecd8'
    ctx.strokeStyle = '#252523'
    ctx.lineWidth = 3
    roundedRect(ctx, obstacle.x, obstacle.y, obstacle.width, obstacle.height, 8)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }
}

function drawTower(ctx: CanvasRenderingContext2D, tower: GameState['towers'][number], selected: boolean): void {
  const family = TOWER_FAMILIES[tower.family]
  ctx.save()
  ctx.translate(tower.position.x, tower.position.y)

  if (selected) {
    ctx.beginPath()
    ctx.arc(0, 0, tower.range, 0, Math.PI * 2)
    ctx.fillStyle = `${family.color}22`
    ctx.fill()
    ctx.setLineDash([8, 7])
    ctx.strokeStyle = family.color
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.beginPath()
  ctx.arc(4, 6, 25, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(37,37,35,0.20)'
  ctx.fill()
  ctx.beginPath()
  ctx.arc(0, 0, 25, 0, Math.PI * 2)
  ctx.fillStyle = family.color
  ctx.fill()
  ctx.strokeStyle = '#252523'
  ctx.lineWidth = 4
  ctx.stroke()

  ctx.fillStyle = '#fffdf8'
  ctx.font = '900 28px "Trebuchet MS", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(family.operator, 0, 1)

  if (tower.reductions > 0) {
    ctx.beginPath()
    ctx.arc(19, -18, 9, 0, Math.PI * 2)
    ctx.fillStyle = '#f5c84c'
    ctx.fill()
    ctx.strokeStyle = '#252523'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  ctx.restore()
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: EnemyInstance): void {
  const terms = countTerms(enemy.ast)
  const expression = formatAst(enemy.ast)
  const text = expression.length > 22 ? `${expression.slice(0, 21)}…` : expression
  const baseRadius = enemy.archetype === 'boss' ? 38 : enemy.archetype === 'tank' ? 31 : 27
  const layerColor = terms <= 1
    ? '#79bfe1'
    : terms === 2
      ? '#70b85d'
      : terms === 3
        ? '#f5c84c'
        : terms === 4
          ? '#e98545'
          : '#d65570'
  const fillColor = enemy.archetype === 'boss' ? '#793db3' : layerColor
  ctx.save()
  ctx.translate(enemy.position.x, enemy.position.y)

  if (enemy.frozenRemainingMs > 0) {
    ctx.beginPath()
    ctx.arc(0, 0, baseRadius + 8, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(121, 191, 225, 0.30)'
    ctx.fill()
  }

  ctx.beginPath()
  if (enemy.archetype === 'boss') {
    for (let i = 0; i < 8; i += 1) {
      const angle = (-Math.PI / 2) + i * (Math.PI / 4)
      const x = Math.cos(angle) * baseRadius
      const y = Math.sin(angle) * baseRadius
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
  } else if (enemy.archetype === 'tank') {
    ctx.roundRect(-baseRadius, -baseRadius, baseRadius * 2, baseRadius * 2, 8)
  } else if (enemy.archetype === 'splitter') {
    for (let i = 0; i < 6; i += 1) {
      const angle = (-Math.PI / 2) + i * (Math.PI / 3)
      const x = Math.cos(angle) * baseRadius
      const y = Math.sin(angle) * baseRadius
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
  } else {
    ctx.arc(0, 0, baseRadius, 0, Math.PI * 2)
  }
  ctx.fillStyle = fillColor
  ctx.fill()
  ctx.strokeStyle = '#252523'
  ctx.lineWidth = enemy.archetype === 'boss' ? 5 : 3
  ctx.stroke()

  const layerCount = Math.max(1, Math.min(terms, 4))
  ctx.globalAlpha = 0.28
  ctx.fillStyle = enemy.archetype === 'boss' ? '#f5c84c' : '#fffdf8'
  for (let i = 0; i < layerCount; i += 1) {
    ctx.beginPath()
    ctx.arc(0, 0, Math.max(7, baseRadius - i * 5), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  ctx.fillStyle = enemy.archetype === 'boss' ? '#fffdf8' : '#252523'
  const fontSize = Math.max(9, Math.min(enemy.archetype === 'boss' ? 15 : 13, 190 / text.length))
  ctx.font = `800 ${fontSize}px "Courier New", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const textWidth = Math.min(196, ctx.measureText(text).width + 10)
  if (expression.length > 8) {
    ctx.fillStyle = enemy.archetype === 'boss' ? '#553184' : '#fffdf8'
    ctx.strokeStyle = '#252523'
    ctx.lineWidth = 2
    roundedRect(ctx, -textWidth / 2, -11, textWidth, 22, 6)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = enemy.archetype === 'boss' ? '#fffdf8' : '#252523'
  }
  ctx.fillText(text, 0, 1)

  if (enemy.archetype === 'boss') {
    ctx.beginPath()
    ctx.moveTo(-18, -baseRadius - 8)
    ctx.lineTo(-12, -baseRadius - 24)
    ctx.lineTo(-3, -baseRadius - 12)
    ctx.lineTo(6, -baseRadius - 26)
    ctx.lineTo(15, -baseRadius - 10)
    ctx.closePath()
    ctx.fillStyle = '#f5c84c'
    ctx.fill()
    ctx.strokeStyle = '#252523'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  ctx.restore()
}

function drawProjectile(ctx: CanvasRenderingContext2D, projectile: ProjectileInstance, state: GameState): void {
  const target = state.enemies.find((enemy) => enemy.id === projectile.targetId)
  ctx.save()
  ctx.beginPath()
  ctx.arc(projectile.position.x, projectile.position.y, projectile.impactReduced ? 7 : 5, 0, Math.PI * 2)
  ctx.fillStyle = projectile.impactReduced ? '#f5c84c' : '#fffdf8'
  ctx.fill()
  ctx.strokeStyle = '#252523'
  ctx.lineWidth = 2
  ctx.stroke()
  if (target) {
    ctx.beginPath()
    ctx.moveTo(projectile.position.x, projectile.position.y)
    ctx.lineTo(target.position.x, target.position.y)
    ctx.strokeStyle = 'rgba(37,37,35,0.22)'
    ctx.setLineDash([4, 8])
    ctx.stroke()
  }
  ctx.restore()
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: EffectInstance): void {
  const alpha = Math.min(1, Math.max(0.15, effect.remainingMs / 600))
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(effect.position.x, effect.position.y)
  if (effect.kind === 'blizzard') {
    ctx.fillStyle = '#79bfe1'
    ctx.beginPath()
    ctx.arc(0, 0, 110, 0, Math.PI * 2)
    ctx.fill()
  } else if (effect.kind === 'simplify') {
    ctx.fillStyle = 'rgba(245, 200, 76, 0.40)'
    ctx.beginPath()
    ctx.arc(0, 0, 75, 0, Math.PI * 2)
    ctx.fill()
  } else if (effect.kind === 'error') {
    ctx.strokeStyle = '#b84b47'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-18, -18)
    ctx.lineTo(18, 18)
    ctx.moveTo(18, -18)
    ctx.lineTo(-18, 18)
    ctx.stroke()
  } else {
    ctx.fillStyle = effect.kind === 'impact' ? '#f5c84c' : '#fffdf8'
    ctx.beginPath()
    ctx.arc(0, 0, 18, 0, Math.PI * 2)
    ctx.fill()
  }
  if (effect.text) {
    ctx.fillStyle = '#252523'
    ctx.strokeStyle = '#fffdf8'
    ctx.lineWidth = 5
    ctx.font = '900 18px "Trebuchet MS", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.strokeText(effect.text, 0, -28)
    ctx.fillText(effect.text, 0, -28)
  }
  ctx.restore()
}

function drawPlacement(ctx: CanvasRenderingContext2D, props: GameCanvasProps): void {
  if (!props.placementFamily || !props.placementPosition) return
  const valid = props.placementValid === true
  const family = TOWER_FAMILIES[props.placementFamily]
  const { x, y } = props.placementPosition
  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, family.range, 0, Math.PI * 2)
  ctx.fillStyle = valid ? 'rgba(112, 184, 93, 0.16)' : 'rgba(184, 75, 71, 0.18)'
  ctx.fill()
  ctx.setLineDash([8, 7])
  ctx.strokeStyle = valid ? '#70b85d' : '#b84b47'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.setLineDash([])

  ctx.globalAlpha = 0.82
  ctx.beginPath()
  ctx.arc(x, y, 25, 0, Math.PI * 2)
  ctx.fillStyle = family.color
  ctx.fill()
  ctx.strokeStyle = '#252523'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = '#fffdf8'
  ctx.font = '900 28px "Trebuchet MS", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(family.operator, x, y + 1)
  ctx.globalAlpha = 1
  if (!valid) {
    ctx.strokeStyle = '#b84b47'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(x - 12, y - 12)
    ctx.lineTo(x + 12, y + 12)
    ctx.moveTo(x + 12, y - 12)
    ctx.lineTo(x - 12, y + 12)
    ctx.stroke()
  }
  ctx.restore()
}

function drawKeyboardCursor(ctx: CanvasRenderingContext2D, point: Point): void {
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = '#252523'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(point.x, point.y, 22, 0, Math.PI * 2)
  ctx.moveTo(point.x - 30, point.y)
  ctx.lineTo(point.x + 30, point.y)
  ctx.moveTo(point.x, point.y - 30)
  ctx.lineTo(point.x, point.y + 30)
  ctx.stroke()
  ctx.restore()
}

export function GameCanvas(props: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { state, ariaLabel, onBoardClick, onBoardHover } = props
  const [keyboardPosition, setKeyboardPosition] = useState<Point>({ x: 40, y: 40 })
  const [keyboardCursorVisible, setKeyboardCursorVisible] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cssWidth = rect.width > 0 ? rect.width : WIDTH
      const cssHeight = rect.height > 0 ? rect.height : HEIGHT
      const pixelWidth = Math.max(1, Math.round(cssWidth * dpr))
      const pixelHeight = Math.max(1, Math.round(cssHeight * dpr))
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(canvas.width / WIDTH, 0, 0, canvas.height / HEIGHT, 0, 0)
      ctx.clearRect(0, 0, WIDTH, HEIGHT)

      drawBackground(ctx, state.map.themeId)
      for (const path of state.map.paths) drawPath(ctx, path)
      drawObstacles(ctx, state)
      for (const tower of state.towers) {
        drawTower(ctx, tower, tower.id === props.selectedTowerId)
      }
      for (const projectile of state.projectiles) drawProjectile(ctx, projectile, state)
      for (const enemy of state.enemies) drawEnemy(ctx, enemy)
      for (const effect of state.effects) drawEffect(ctx, effect)
      drawPlacement(ctx, props)
      if (keyboardCursorVisible) drawKeyboardCursor(ctx, keyboardPosition)
    }

    draw()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [state, props, keyboardPosition, keyboardCursorVisible])

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLCanvasElement>) => {
    const directions: Record<string, Point> = {
      ArrowDown: { x: 0, y: 20 },
      ArrowLeft: { x: -20, y: 0 },
      ArrowRight: { x: 20, y: 0 },
      ArrowUp: { x: 0, y: -20 },
    }
    const direction = directions[event.key]
    if (direction) {
      event.preventDefault()
      const next = {
        x: Math.max(0, Math.min(WIDTH, keyboardPosition.x + direction.x)),
        y: Math.max(0, Math.min(HEIGHT, keyboardPosition.y + direction.y)),
      }
      setKeyboardPosition(next)
      setKeyboardCursorVisible(true)
      onBoardHover?.(next)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      setKeyboardCursorVisible(true)
      onBoardClick(keyboardPosition)
    }
  }

  const toLogicalPoint = (event: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 }
    return {
      x: Math.max(0, Math.min(WIDTH, ((event.clientX - rect.left) / rect.width) * WIDTH)),
      y: Math.max(0, Math.min(HEIGHT, ((event.clientY - rect.top) / rect.height) * HEIGHT)),
    }
  }

  return (
    <canvas
      ref={canvasRef}
      width={WIDTH}
      height={HEIGHT}
      role="application"
      aria-label={ariaLabel}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerMove={(event) => {
        setKeyboardCursorVisible(false)
        if (onBoardHover) onBoardHover(toLogicalPoint(event))
      }}
      onPointerDown={(event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return
        event.preventDefault()
        setKeyboardCursorVisible(false)
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // Pointer capture is an enhancement; touch/click remains usable without it.
        }
        onBoardClick(toLogicalPoint(event))
      }}
      style={{
        display: 'block',
        width: '100%',
        aspectRatio: `${WIDTH} / ${HEIGHT}`,
        touchAction: 'none',
        cursor: props.placementFamily ? 'crosshair' : 'pointer',
      }}
    />
  )
}
