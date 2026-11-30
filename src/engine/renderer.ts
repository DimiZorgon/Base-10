import { TOWER_FAMILIES, TOWER_STAGES } from '../data'
import type {
  GameMap,
  MapDecoration,
  MapObstacle,
  MapThemeId,
  Point,
  TowerFamilyId,
} from '../data'
import { countTerms, formatAst } from './ast'
import type {
  EffectInstance,
  EnemyInstance,
  GameState,
  ProjectileInstance,
  TowerInstance,
} from './simulation'

export const CANVAS_WIDTH = 1000
export const CANVAS_HEIGHT = 600
const INK = '#18181b'

export interface RenderOptions {
  readonly placementFamily: TowerFamilyId | null
  readonly placementPosition: Point | null
  readonly placementValid: boolean | null
  readonly selectedTowerId: number | null
  readonly keyboardCursor: Point | null
}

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

function drawGrid(
  ctx: CanvasRenderingContext2D,
  color: string,
  size: number,
  lineWidth = 1,
): void {
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = lineWidth
  ctx.beginPath()
  for (let x = 0; x <= CANVAS_WIDTH; x += size) {
    ctx.moveTo(x, 0)
    ctx.lineTo(x, CANVAS_HEIGHT)
  }
  for (let y = 0; y <= CANVAS_HEIGHT; y += size) {
    ctx.moveTo(0, y)
    ctx.lineTo(CANVAS_WIDTH, y)
  }
  ctx.stroke()
  ctx.restore()
}

function drawBackground(ctx: CanvasRenderingContext2D, themeId: MapThemeId): void {
  ctx.fillStyle = '#faf7f0'
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  switch (themeId) {
    case 'tutorial-paper': {
      ctx.fillStyle = '#fffdf4'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      drawGrid(ctx, 'rgba(59, 130, 246, 0.13)', 25)
      drawGrid(ctx, 'rgba(59, 130, 246, 0.08)', 100, 1.5)
      ctx.fillStyle = 'rgba(225, 29, 72, 0.35)'
      ctx.fillRect(62, 0, 3, CANVAS_HEIGHT)
      // Notebook spiral rings on the left
      ctx.fillStyle = '#3f3f46'
      for (let y = 26; y < CANVAS_HEIGHT; y += 38) {
        ctx.beginPath()
        ctx.arc(16, y, 6, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = INK
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(0, y - 2)
        ctx.lineTo(16, y - 2)
        ctx.stroke()
      }
      break
    }
    case 'seyes-notebook': {
      ctx.fillStyle = '#fffef6'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      drawGrid(ctx, 'rgba(99, 102, 241, 0.12)', 16)
      drawGrid(ctx, 'rgba(79, 70, 229, 0.28)', 64, 1.4)
      ctx.fillStyle = 'rgba(239, 68, 68, 0.42)'
      ctx.fillRect(72, 0, 3.5, CANVAS_HEIGHT)
      break
    }
    case 'chalkboard': {
      // Classroom dark slate with subtle chalk dust & wooden outer frame
      ctx.fillStyle = '#1f4438'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      ctx.fillStyle = 'rgba(255,255,255,0.03)'
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath()
        ctx.ellipse(160 + i * 150, 180 + (i % 2) * 210, 95, 48, 0.25, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)'
      ctx.lineWidth = 2
      drawGrid(ctx, 'rgba(255,255,255,0.05)', 50)
      ctx.strokeStyle = '#a16207'
      ctx.lineWidth = 14
      ctx.strokeRect(7, 7, CANVAS_WIDTH - 14, CANVAS_HEIGHT - 14)
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.strokeRect(14, 14, CANVAS_WIDTH - 28, CANVAS_HEIGHT - 28)
      break
    }
    case 'school-desk': {
      ctx.fillStyle = '#d9a460'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.2)'
      ctx.lineWidth = 3
      for (let y = 36; y < CANVAS_HEIGHT; y += 52) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.bezierCurveTo(280, y - 16, 660, y + 18, CANVAS_WIDTH, y - 4)
        ctx.stroke()
      }
      // Desk blotter mat in the center-bottom
      ctx.fillStyle = 'rgba(254, 249, 195, 0.24)'
      roundedRect(ctx, 28, 24, CANVAS_WIDTH - 56, CANVAS_HEIGHT - 48, 18)
      ctx.fill()
      break
    }
    case 'classroom': {
      ctx.fillStyle = '#efe6d0'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      drawGrid(ctx, 'rgba(120, 113, 108, 0.14)', 60)
      // Top wall strip with sunlit classroom windows
      ctx.fillStyle = '#bfdbfe'
      ctx.fillRect(0, 0, CANVAS_WIDTH, 76)
      ctx.fillStyle = '#93c5fd'
      ctx.fillRect(0, 66, CANVAS_WIDTH, 10)
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, 76)
      ctx.lineTo(CANVAS_WIDTH, 76)
      ctx.stroke()
      for (const wx of [125, 255, 605]) {
        ctx.fillStyle = '#e0f2fe'
        roundedRect(ctx, wx, 12, 84, 48, 6)
        ctx.fill()
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(wx + 42, 12)
        ctx.lineTo(wx + 42, 60)
        ctx.stroke()
      }
      break
    }
    case 'playground': {
      // Asphalt courtyard + green grass border strip
      ctx.fillStyle = '#cbd5e1'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      ctx.fillStyle = '#86efac'
      ctx.fillRect(0, 0, CANVAS_WIDTH, 28)
      ctx.fillRect(0, CANVAS_HEIGHT - 28, CANVAS_WIDTH, 28)
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(0, 28)
      ctx.lineTo(CANVAS_WIDTH, 28)
      ctx.moveTo(0, CANVAS_HEIGHT - 28)
      ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT - 28)
      ctx.stroke()
      // Painted white court lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)'
      ctx.lineWidth = 4
      ctx.strokeRect(48, 48, CANVAS_WIDTH - 96, CANVAS_HEIGHT - 96)
      ctx.beginPath()
      ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 92, 0, Math.PI * 2)
      ctx.stroke()
      break
    }
    case 'cafeteria-tiles': {
      ctx.fillStyle = '#f8f5ec'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      for (let y = 0; y < CANVAS_HEIGHT; y += 50) {
        for (let x = 0; x < CANVAS_WIDTH; x += 50) {
          if (((x / 50) + (y / 50)) % 2 === 0) {
            ctx.fillStyle = '#e2e8f0'
            ctx.fillRect(x, y, 50, 50)
          }
        }
      }
      drawGrid(ctx, 'rgba(100, 116, 139, 0.2)', 50)
      break
    }
    case 'library-shelves': {
      // Warm parquet flooring
      ctx.fillStyle = '#e7cfa6'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      ctx.strokeStyle = 'rgba(120, 53, 15, 0.18)'
      ctx.lineWidth = 2
      for (let y = 0; y < CANVAS_HEIGHT; y += 28) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(CANVAS_WIDTH, y)
        ctx.stroke()
        const offset = (y / 28) % 2 === 0 ? 0 : 45
        for (let x = offset; x < CANVAS_WIDTH; x += 90) {
          ctx.beginPath()
          ctx.moveTo(x, y)
          ctx.lineTo(x, y + 28)
          ctx.stroke()
        }
      }
      // Reading carpet in the center
      ctx.fillStyle = 'rgba(190, 24, 93, 0.12)'
      roundedRect(ctx, 290, 252, 410, 96, 14)
      ctx.fill()
      break
    }
    case 'science-lab': {
      // Labo-118 clean mint tile floor + hazard stripe edge
      ctx.fillStyle = '#ecfdf5'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      drawGrid(ctx, 'rgba(16, 185, 129, 0.16)', 40)
      ctx.fillStyle = '#d1fae5'
      ctx.fillRect(0, 0, CANVAS_WIDTH, 24)
      ctx.fillRect(0, CANVAS_HEIGHT - 24, CANVAS_WIDTH, 24)
      break
    }
    case 'gymnasium-court': {
      // Polished maple basketball court
      ctx.fillStyle = '#eab676'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      ctx.strokeStyle = 'rgba(146, 64, 14, 0.14)'
      ctx.lineWidth = 2
      for (let y = 20; y < CANVAS_HEIGHT; y += 24) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(CANVAS_WIDTH, y)
        ctx.stroke()
      }
      ctx.strokeStyle = '#fffbeb'
      ctx.lineWidth = 5
      ctx.strokeRect(48, 42, CANVAS_WIDTH - 96, CANVAS_HEIGHT - 84)
      ctx.beginPath()
      ctx.moveTo(CANVAS_WIDTH / 2, 42)
      ctx.lineTo(CANVAS_WIDTH / 2, CANVAS_HEIGHT - 42)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, 78, 0, Math.PI * 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(48, CANVAS_HEIGHT / 2, 120, -Math.PI / 2, Math.PI / 2)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(CANVAS_WIDTH - 48, CANVAS_HEIGHT / 2, 120, Math.PI / 2, (3 * Math.PI) / 2)
      ctx.stroke()
      break
    }
    case 'exam-paper': {
      ctx.fillStyle = '#fffef9'
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      drawGrid(ctx, 'rgba(59, 130, 246, 0.15)', 24)
      ctx.fillStyle = 'rgba(225, 29, 72, 0.32)'
      ctx.fillRect(72, 0, 3, CANVAS_HEIGHT)
      // Red exam grade stamp top-left
      ctx.save()
      ctx.translate(155, 58)
      ctx.rotate(-0.08)
      ctx.strokeStyle = 'rgba(225, 29, 72, 0.45)'
      ctx.lineWidth = 3
      roundedRect(ctx, -64, -22, 128, 44, 6)
      ctx.stroke()
      ctx.fillStyle = 'rgba(225, 29, 72, 0.55)'
      ctx.font = '800 18px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('20 / 20 ?', 0, 1)
      ctx.restore()
      break
    }
  }
}

function drawSchoolProp(
  ctx: CanvasRenderingContext2D,
  prop: MapObstacle | MapDecoration,
  isBlocking: boolean,
): void {
  const { x, y, width, height, kind, rotation = 0, label } = prop
  const cx = x + width / 2
  const cy = y + height / 2
  ctx.save()
  ctx.translate(cx, cy)
  if (rotation !== 0) ctx.rotate(rotation)
  ctx.translate(-width / 2, -height / 2)

  if (isBlocking && kind !== 'hopscotch') {
    ctx.fillStyle = 'rgba(24, 24, 27, 0.2)'
    roundedRect(ctx, 5, 7, width, height, 10)
    ctx.fill()
  }

  switch (kind) {
    case 'desk': {
      // Tucked chair at bottom
      ctx.fillStyle = '#3b82f6'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      roundedRect(ctx, width * 0.24, height - 16, width * 0.52, 16, 5)
      ctx.fill()
      ctx.stroke()
      // Wooden desk top
      ctx.fillStyle = '#eab308'
      roundedRect(ctx, 0, 0, width, height - 10, 8)
      ctx.fill()
      ctx.stroke()
      // Wood bevel highlight
      ctx.fillStyle = '#fde047'
      roundedRect(ctx, 4, 4, width - 8, 10, 4)
      ctx.fill()
      // Open notebook on desk
      ctx.fillStyle = '#ffffff'
      roundedRect(ctx, width * 0.16, 12, width * 0.44, height * 0.46, 3)
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(width * 0.38, 12)
      ctx.lineTo(width * 0.38, 12 + height * 0.46)
      ctx.stroke()
      // Yellow pencil
      ctx.fillStyle = '#f97316'
      roundedRect(ctx, width * 0.68, 16, 8, height * 0.4, 2)
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'teacher-desk': {
      ctx.fillStyle = '#92400e'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 0, width, height, 8)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#b45309'
      roundedRect(ctx, 5, 5, width - 10, height - 14, 5)
      ctx.fill()
      // Paper stack
      ctx.fillStyle = '#fffdf8'
      roundedRect(ctx, 12, 14, 34, 40, 3)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#e11d48'
      ctx.fillRect(18, 22, 16, 4)
      // Shiny red apple
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(width - 24, height * 0.45, 11, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#22c55e'
      ctx.beginPath()
      ctx.ellipse(width - 20, height * 0.25, 6, 3, -0.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'chalkboard': {
      ctx.fillStyle = '#92400e'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 0, width, height, 6)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#14532d'
      roundedRect(ctx, 6, 6, width - 12, height - 14, 3)
      ctx.fill()
      ctx.stroke()
      // Chalk & eraser on ledge
      ctx.fillStyle = '#fef08a'
      ctx.fillRect(18, height - 9, 22, 5)
      ctx.fillStyle = '#f8fafc'
      ctx.fillRect(46, height - 9, 14, 4)
      ctx.fillStyle = '#f8fafc'
      ctx.font = '700 16px "JetBrains Mono", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(label ?? 'f(x) = x²', width / 2, height / 2 - 2)
      break
    }
    case 'tree': {
      const r = Math.min(width, height) / 2
      const tx = width / 2
      const ty = height / 2
      // Trunk peeking out
      ctx.fillStyle = '#78350f'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, tx - 8, ty + r * 0.45, 16, r * 0.55, 4)
      ctx.fill()
      ctx.stroke()
      // Multi-lobe comic canopy
      const lobes = [
        [0, 0, r * 0.85, '#16a34a'],
        [-r * 0.42, -r * 0.15, r * 0.52, '#22c55e'],
        [r * 0.42, -r * 0.1, r * 0.5, '#15803d'],
        [-r * 0.1, -r * 0.42, r * 0.52, '#22c55e'],
        [0, r * 0.34, r * 0.48, '#15803d'],
      ] as const
      for (const [lx, ly, lr, col] of lobes) {
        ctx.fillStyle = col
        ctx.beginPath()
        ctx.arc(tx + lx, ty + ly, lr, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      // Highlight puff
      ctx.fillStyle = '#86efac'
      ctx.beginPath()
      ctx.arc(tx - r * 0.25, ty - r * 0.28, r * 0.22, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'bush': {
      ctx.fillStyle = '#16a34a'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      for (const [bx, by, br] of [
        [width * 0.28, height * 0.56, height * 0.42],
        [width * 0.72, height * 0.56, height * 0.4],
        [width * 0.5, height * 0.42, height * 0.46],
      ]) {
        ctx.beginPath()
        ctx.arc(bx, by, br, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
      }
      ctx.fillStyle = '#fb7185'
      ctx.beginPath()
      ctx.arc(width * 0.36, height * 0.44, 4, 0, Math.PI * 2)
      ctx.arc(width * 0.64, height * 0.52, 4, 0, Math.PI * 2)
      ctx.fill()
      break
    }
    case 'bench': {
      ctx.fillStyle = '#334155'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      ctx.fillRect(10, 4, 10, height - 8)
      ctx.strokeRect(10, 4, 10, height - 8)
      ctx.fillRect(width - 20, 4, 10, height - 8)
      ctx.strokeRect(width - 20, 4, 10, height - 8)
      for (let i = 0; i < 3; i += 1) {
        ctx.fillStyle = i === 0 ? '#f59e0b' : '#d97706'
        roundedRect(ctx, 2, 5 + i * 11, width - 4, 9, 3)
        ctx.fill()
        ctx.stroke()
      }
      break
    }
    case 'hopscotch': {
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3
      const cells = [
        [width * 0.28, height - 24, 1],
        [width * 0.28, height - 48, 2],
        [width * 0.05, height - 72, 3],
        [width * 0.52, height - 72, 4],
        [width * 0.28, height - 96, 5],
      ] as const
      ctx.font = '800 13px "Fredoka", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      for (const [cx0, cy0, num] of cells) {
        ctx.fillStyle = 'rgba(255,255,255,0.22)'
        ctx.fillRect(cx0, cy0, width * 0.42, 22)
        ctx.strokeRect(cx0, cy0, width * 0.42, 22)
        ctx.fillStyle = '#ffffff'
        ctx.fillText(String(num), cx0 + width * 0.21, cy0 + 12)
      }
      break
    }
    case 'bookshelf': {
      ctx.fillStyle = '#78350f'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 0, width, height, 6)
      ctx.fill()
      ctx.stroke()
      const bookColors = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#a855f7', '#f97316']
      let bx = 8
      let idx = 0
      while (bx < width - 16) {
        const bw = 11 + (idx % 3) * 3
        ctx.fillStyle = bookColors[idx % bookColors.length]
        ctx.fillRect(bx, 6, bw, height - 12)
        ctx.strokeRect(bx, 6, bw, height - 12)
        bx += bw + 2
        idx += 1
      }
      break
    }
    case 'lab-bench': {
      // Labo-118 science counter with flasks and tubes
      ctx.fillStyle = '#334155'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 0, width, height, 10)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#cbd5e1'
      roundedRect(ctx, 6, 6, width - 12, height - 14, 6)
      ctx.fill()
      // Green Erlenmeyer flask
      ctx.fillStyle = '#10b981'
      ctx.beginPath()
      ctx.moveTo(28, 18)
      ctx.lineTo(16, height - 16)
      ctx.lineTo(40, height - 16)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      // Blue beaker
      ctx.fillStyle = '#38bdf8'
      roundedRect(ctx, width - 42, 20, 22, height - 34, 4)
      ctx.fill()
      ctx.stroke()
      if (label) {
        ctx.fillStyle = '#fef08a'
        roundedRect(ctx, width / 2 - 42, height / 2 - 12, 84, 24, 5)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = INK
        ctx.font = '800 12px "JetBrains Mono", monospace'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(label, width / 2, height / 2 + 1)
      }
      break
    }
    case 'cafeteria-table': {
      ctx.fillStyle = '#f8fafc'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 10, width, height - 20, 8)
      ctx.fill()
      ctx.stroke()
      // Stools
      for (const sx of [24, width / 2, width - 24]) {
        for (const sy of [6, height - 6]) {
          ctx.fillStyle = '#f97316'
          ctx.beginPath()
          ctx.arc(sx, sy, 9, 0, Math.PI * 2)
          ctx.fill()
          ctx.stroke()
        }
      }
      // Food trays
      ctx.fillStyle = '#38bdf8'
      roundedRect(ctx, 16, 18, 36, height - 36, 4)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#fb7185'
      roundedRect(ctx, width - 52, 18, 36, height - 36, 4)
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'locker': {
      ctx.fillStyle = '#60a5fa'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 0, width, height, 6)
      ctx.fill()
      ctx.stroke()
      const doors = 3
      const dw = width / doors
      for (let i = 0; i < doors; i += 1) {
        ctx.strokeRect(i * dw, 0, dw, height)
        ctx.fillStyle = '#1e3a8a'
        ctx.fillRect(i * dw + 6, 12, dw - 12, 4)
        ctx.fillRect(i * dw + 6, 20, dw - 12, 4)
        ctx.fillStyle = '#facc15'
        ctx.beginPath()
        ctx.arc(i * dw + dw - 8, height / 2, 3.5, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    }
    case 'ruler-eraser': {
      const horizontal = width >= height
      ctx.fillStyle = '#fbbf24'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      if (horizontal) {
        roundedRect(ctx, 0, 0, width * 0.72, height, 5)
        ctx.fill()
        ctx.stroke()
        for (let rx = 10; rx < width * 0.68; rx += 12) {
          ctx.beginPath()
          ctx.moveTo(rx, 0)
          ctx.lineTo(rx, rx % 24 === 0 ? 14 : 8)
          ctx.stroke()
        }
        // Pink/blue eraser
        ctx.fillStyle = '#fb7185'
        roundedRect(ctx, width * 0.76, 4, width * 0.14, height - 8, 4)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#38bdf8'
        roundedRect(ctx, width * 0.89, 4, width * 0.11, height - 8, 4)
        ctx.fill()
        ctx.stroke()
      } else {
        roundedRect(ctx, 0, 0, width, height * 0.72, 5)
        ctx.fill()
        ctx.stroke()
        for (let ry = 10; ry < height * 0.68; ry += 12) {
          ctx.beginPath()
          ctx.moveTo(0, ry)
          ctx.lineTo(ry % 24 === 0 ? 14 : 8, ry)
          ctx.stroke()
        }
        ctx.fillStyle = '#fb7185'
        roundedRect(ctx, 4, height * 0.76, width - 8, height * 0.14, 4)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = '#38bdf8'
        roundedRect(ctx, 4, height * 0.89, width - 8, height * 0.11, 4)
        ctx.fill()
        ctx.stroke()
      }
      break
    }
    case 'notebook-stack': {
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      ctx.fillStyle = '#38bdf8'
      roundedRect(ctx, 6, 8, width - 6, height - 8, 6)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#f43f5e'
      roundedRect(ctx, 0, 0, width - 8, height - 8, 6)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#fffdf8'
      roundedRect(ctx, 14, 14, width - 38, 22, 4)
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'gym-hoop': {
      ctx.fillStyle = '#f8fafc'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      roundedRect(ctx, 0, 0, width, height, 6)
      ctx.fill()
      ctx.stroke()
      ctx.strokeStyle = '#ef4444'
      ctx.lineWidth = 4
      ctx.strokeRect(6, 12, width - 12, height - 24)
      // Orange hoop circle
      const hoopX = x < 500 ? width + 8 : -8
      ctx.strokeStyle = '#f97316'
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.arc(hoopX, height / 2, 16, 0, Math.PI * 2)
      ctx.stroke()
      break
    }
    case 'clock': {
      const r = Math.min(width, height) / 2
      ctx.fillStyle = '#ffffff'
      ctx.strokeStyle = INK
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.arc(width / 2, height / 2, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(width / 2, height / 2)
      ctx.lineTo(width / 2, height / 2 - r * 0.62)
      ctx.moveTo(width / 2, height / 2)
      ctx.lineTo(width / 2 + r * 0.48, height / 2 + 2)
      ctx.stroke()
      break
    }
    case 'globe': {
      const r = Math.min(width, height) * 0.42
      ctx.fillStyle = '#38bdf8'
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.arc(width / 2, height / 2 - 4, r, 0, Math.PI * 2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#22c55e'
      ctx.beginPath()
      ctx.arc(width / 2 - 5, height / 2 - 7, r * 0.45, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#92400e'
      roundedRect(ctx, width / 2 - 12, height - 12, 24, 10, 3)
      ctx.fill()
      ctx.stroke()
      break
    }
    case 'pencil-cup': {
      ctx.strokeStyle = INK
      ctx.lineWidth = 2.5
      // Pencils sticking out
      for (const [px, col, rot] of [
        [14, '#ef4444', -0.2],
        [24, '#facc15', 0.05],
        [34, '#22c55e', 0.22],
      ] as const) {
        ctx.save()
        ctx.translate(px, 18)
        ctx.rotate(rot)
        ctx.fillStyle = col
        roundedRect(ctx, -4, -14, 8, 22, 2)
        ctx.fill()
        ctx.stroke()
        ctx.restore()
      }
      ctx.fillStyle = '#a855f7'
      roundedRect(ctx, 8, 18, width - 16, height - 20, 6)
      ctx.fill()
      ctx.stroke()
      break
    }
  }
  ctx.restore()
}

function traceSmoothPath(ctx: CanvasRenderingContext2D, points: readonly Point[]): void {
  ctx.beginPath()
  ctx.moveTo(points[0].x, points[0].y)
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1]
    const curr = points[i]
    const next = points[i + 1]
    const v1x = curr.x - prev.x
    const v1y = curr.y - prev.y
    const v2x = next.x - curr.x
    const v2y = next.y - curr.y
    const d1 = Math.hypot(v1x, v1y)
    const d2 = Math.hypot(v2x, v2y)
    const cornerRadius = Math.min(26, d1 * 0.35, d2 * 0.35)
    if (d1 > 0 && d2 > 0) {
      const p1x = curr.x - (v1x / d1) * cornerRadius
      const p1y = curr.y - (v1y / d1) * cornerRadius
      const p2x = curr.x + (v2x / d2) * cornerRadius
      const p2y = curr.y + (v2y / d2) * cornerRadius
      ctx.lineTo(p1x, p1y)
      ctx.quadraticCurveTo(curr.x, curr.y, p2x, p2y)
    } else {
      ctx.lineTo(curr.x, curr.y)
    }
  }
  ctx.lineTo(points[points.length - 1].x, points[points.length - 1].y)
}

function drawPaths(
  ctx: CanvasRenderingContext2D,
  map: GameMap,
  elapsedMs: number,
  lives: number,
): void {
  const pathFill = map.themeId === 'chalkboard'
    ? '#336353'
    : map.themeId === 'playground'
      ? '#eab308'
      : map.themeId === 'science-lab'
        ? '#cbd5e1'
        : '#e7c680'

  for (const points of map.paths) {
    if (points.length < 2) continue
    ctx.save()
    ctx.lineJoin = 'round'
    ctx.lineCap = 'round'

    // Drop shadow under road
    ctx.save()
    ctx.translate(3, 5)
    traceSmoothPath(ctx, points)
    ctx.strokeStyle = 'rgba(24, 24, 27, 0.16)'
    ctx.lineWidth = 68
    ctx.stroke()
    ctx.restore()

    // Ink outline
    traceSmoothPath(ctx, points)
    ctx.strokeStyle = INK
    ctx.lineWidth = 68
    ctx.stroke()

    // Inner track fill
    traceSmoothPath(ctx, points)
    ctx.strokeStyle = pathFill
    ctx.lineWidth = 58
    ctx.stroke()

    // Animated dashed centerline
    traceSmoothPath(ctx, points)
    ctx.setLineDash([16, 18])
    ctx.lineDashOffset = -(elapsedMs * 0.03)
    ctx.strokeStyle = 'rgba(255, 253, 244, 0.88)'
    ctx.lineWidth = 4
    ctx.stroke()
    ctx.setLineDash([])

    // Clear comic directional chevrons along longer segments
    for (let i = 1; i < points.length; i += 1) {
      const a = points[i - 1]
      const b = points[i]
      const segLen = Math.hypot(b.x - a.x, b.y - a.y)
      if (segLen < 90) continue
      const mx = (a.x + b.x) / 2
      const my = (a.y + b.y) / 2
      const angle = Math.atan2(b.y - a.y, b.x - a.x)
      ctx.save()
      ctx.translate(mx, my)
      ctx.rotate(angle)
      ctx.fillStyle = 'rgba(24, 24, 27, 0.35)'
      ctx.beginPath()
      ctx.moveTo(8, 0)
      ctx.lineTo(-6, -7)
      ctx.lineTo(-3, 0)
      ctx.lineTo(-6, 7)
      ctx.closePath()
      ctx.fill()
      ctx.restore()
    }
    ctx.restore()
  }

  // Entry portals
  for (const points of map.paths) {
    if (points.length === 0) continue
    const start = points[0]
    ctx.save()
    ctx.translate(start.x, start.y)
    ctx.fillStyle = '#22c55e'
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    roundedRect(ctx, -18, -22, 36, 44, 8)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.font = '900 18px "Fredoka", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('▶', 1, 1)
    ctx.restore()
  }

  // Schoolhouse Base-10 gate at final endpoint
  const firstPath = map.paths[0]
  if (firstPath && firstPath.length > 0) {
    const end = firstPath[firstPath.length - 1]
    ctx.save()
    ctx.translate(end.x - 10, end.y)
    ctx.fillStyle = 'rgba(24,24,27,0.22)'
    roundedRect(ctx, -20, -24, 48, 56, 10)
    ctx.fill()
    // Building body
    ctx.fillStyle = '#fef3c7'
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    roundedRect(ctx, -24, -28, 46, 54, 8)
    ctx.fill()
    ctx.stroke()
    // Red roof
    ctx.fillStyle = '#e11d48'
    ctx.beginPath()
    ctx.moveTo(-29, -24)
    ctx.lineTo(-1, -44)
    ctx.lineTo(27, -24)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    // Door
    ctx.fillStyle = '#92400e'
    roundedRect(ctx, -11, -2, 20, 28, 4)
    ctx.fill()
    ctx.stroke()
    // Mini 10 badge
    ctx.fillStyle = '#facc15'
    roundedRect(ctx, -15, -24, 28, 16, 4)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = INK
    ctx.font = '800 10px "JetBrains Mono", monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(Number.isFinite(lives) ? `${Math.max(0, lives)}` : '∞', -1, -16)
    ctx.restore()
  }
}

function drawTower(
  ctx: CanvasRenderingContext2D,
  tower: TowerInstance,
  selected: boolean,
  elapsedMs: number,
): void {
  const stageDef = TOWER_STAGES[tower.stage]
  const sinceShot = Math.max(0, elapsedMs - tower.lastFiredAtMs)
  const recoil = sinceShot < 160 ? (1 - sinceShot / 160) * 5 : 0

  ctx.save()
  ctx.translate(tower.position.x, tower.position.y)

  if (selected) {
    ctx.beginPath()
    ctx.arc(0, 0, tower.range, 0, Math.PI * 2)
    ctx.fillStyle = `${stageDef.color}24`
    ctx.fill()
    ctx.setLineDash([9, 7])
    ctx.strokeStyle = stageDef.color
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Comic ground shadow
  ctx.beginPath()
  ctx.arc(4, 6, 26, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(24, 24, 27, 0.24)'
  ctx.fill()

  // Base platform ring
  ctx.beginPath()
  ctx.arc(0, 0, 25, 0, Math.PI * 2)
  ctx.fillStyle = stageDef.accentColor
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.5
  ctx.stroke()

  // Rotating turret/barrel
  ctx.save()
  ctx.rotate(tower.angle)
  ctx.translate(-recoil, 0)
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  if (tower.stage === 'mul' || tower.stage === 'div') {
    // Twin barrels for evolved tier 2
    ctx.fillStyle = stageDef.color
    roundedRect(ctx, 8, -11, 18, 8, 3)
    ctx.fill()
    ctx.stroke()
    roundedRect(ctx, 8, 3, 18, 8, 3)
    ctx.fill()
    ctx.stroke()
  } else if (tower.stage === 'pow' || tower.stage === 'sqrt') {
    // High-tech prism/coil emitter
    ctx.fillStyle = '#fde047'
    ctx.beginPath()
    ctx.moveTo(10, -10)
    ctx.lineTo(29, 0)
    ctx.lineTo(10, 10)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  } else if (tower.family !== 'eq') {
    // Classic pencil/pen barrel
    ctx.fillStyle = stageDef.color
    roundedRect(ctx, 8, -6, 19, 12, 4)
    ctx.fill()
    ctx.stroke()
  }
  ctx.restore()

  // Core turret dome
  ctx.beginPath()
  ctx.arc(0, 0, 19, 0, Math.PI * 2)
  ctx.fillStyle = stageDef.color
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.stroke()

  // Specular highlight arc
  ctx.beginPath()
  ctx.arc(-5, -6, 8, Math.PI * 0.9, Math.PI * 1.65)
  ctx.strokeStyle = 'rgba(255,255,255,0.55)'
  ctx.lineWidth = 3
  ctx.stroke()

  // Operator glyph
  ctx.fillStyle = '#ffffff'
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  const fontSize = stageDef.operator.length > 1 ? 16 : 23
  ctx.font = `900 ${fontSize}px "Fredoka", sans-serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.strokeText(stageDef.operator, 0, 1)
  ctx.fillText(stageDef.operator, 0, 1)

  // Tier pips (3 stars/dots along top)
  for (let pip = 0; pip < 3; pip += 1) {
    const px = (pip - 1) * 11
    const py = -25
    ctx.beginPath()
    ctx.arc(px, py, 4.5, 0, Math.PI * 2)
    ctx.fillStyle = pip < tower.stageTier ? '#facc15' : '#e4e4e7'
    ctx.fill()
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.stroke()
  }

  ctx.restore()
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: EnemyInstance, elapsedMs: number): void {
  const terms = countTerms(enemy.ast)
  const expression = formatAst(enemy.ast)
  const text = expression.length > 22 ? `${expression.slice(0, 21)}…` : expression
  const baseRadius = enemy.archetype === 'boss' ? 37 : enemy.archetype === 'tank' ? 30 : enemy.archetype === 'fast' ? 24 : 26
  const layerColor = terms <= 1
    ? '#38bdf8'
    : terms === 2
      ? '#4ade80'
      : terms === 3
        ? '#facc15'
        : terms === 4
          ? '#fb923c'
          : '#f43f5e'
  const fillColor = enemy.archetype === 'boss' ? '#7c3aed' : layerColor

  ctx.save()
  ctx.translate(enemy.position.x, enemy.position.y)

  // Shadow
  ctx.beginPath()
  ctx.ellipse(3, baseRadius * 0.72, baseRadius * 0.85, baseRadius * 0.36, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(24, 24, 27, 0.2)'
  ctx.fill()

  // Status aura
  if (enemy.frozenRemainingMs > 0) {
    ctx.beginPath()
    ctx.arc(0, 0, baseRadius + 8, 0, Math.PI * 2)
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)'
    ctx.fill()
    ctx.strokeStyle = '#0284c7'
    ctx.lineWidth = 2.5
    ctx.stroke()
  } else if (enemy.slowRemainingMs > 0) {
    ctx.beginPath()
    ctx.arc(0, 0, baseRadius + 6, 0, Math.PI * 2)
    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 2.5
    ctx.setLineDash([5, 5])
    ctx.stroke()
    ctx.setLineDash([])
  }

  // Fast speed wings
  if (enemy.archetype === 'fast') {
    ctx.fillStyle = '#fef08a'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.5
    ctx.beginPath()
    ctx.moveTo(-baseRadius, -6)
    ctx.lineTo(-baseRadius - 12, -13)
    ctx.lineTo(-baseRadius - 6, 0)
    ctx.lineTo(-baseRadius - 12, 9)
    ctx.lineTo(-baseRadius, 6)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }

  // Main marble body
  ctx.beginPath()
  if (enemy.archetype === 'boss') {
    const pulse = 1 + Math.sin(elapsedMs * 0.006) * 0.03
    ctx.scale(pulse, pulse)
    for (let i = 0; i < 8; i += 1) {
      const angle = (-Math.PI / 2) + i * (Math.PI / 4)
      const x = Math.cos(angle) * baseRadius
      const y = Math.sin(angle) * baseRadius
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
  } else if (enemy.archetype === 'tank') {
    ctx.roundRect(-baseRadius, -baseRadius, baseRadius * 2, baseRadius * 2, 10)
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
  ctx.strokeStyle = INK
  ctx.lineWidth = enemy.archetype === 'boss' ? 4 : 3
  ctx.stroke()

  // Bloons-style concentric layer shimmer + glossy highlight
  const layerCount = Math.max(1, Math.min(terms, 4))
  ctx.globalAlpha = 0.24
  ctx.fillStyle = '#ffffff'
  for (let i = 1; i < layerCount; i += 1) {
    ctx.beginPath()
    ctx.arc(0, 0, Math.max(8, baseRadius - i * 5), 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  ctx.beginPath()
  ctx.ellipse(-baseRadius * 0.32, -baseRadius * 0.36, baseRadius * 0.28, baseRadius * 0.14, -0.5, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(255,255,255,0.65)'
  ctx.fill()

  // Splitter crack indicator
  if (enemy.archetype === 'splitter') {
    ctx.strokeStyle = INK
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-6, -baseRadius + 4)
    ctx.lineTo(3, -baseRadius * 0.45)
    ctx.lineTo(-4, baseRadius * 0.45)
    ctx.lineTo(5, baseRadius - 4)
    ctx.stroke()
  }

  // Tank corner rivets
  if (enemy.archetype === 'tank') {
    ctx.fillStyle = INK
    for (const [rx, ry] of [
      [-baseRadius + 7, -baseRadius + 7],
      [baseRadius - 7, -baseRadius + 7],
      [-baseRadius + 7, baseRadius - 7],
      [baseRadius - 7, baseRadius - 7],
    ]) {
      ctx.beginPath()
      ctx.arc(rx, ry, 2.5, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  // Expression pill
  const fontSize = Math.max(10, Math.min(enemy.archetype === 'boss' ? 15 : 14, 170 / Math.max(4, text.length)))
  ctx.font = `700 ${fontSize}px "JetBrains Mono", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  const textWidth = Math.max(34, Math.min(200, ctx.measureText(text).width + 14))
  if (expression.length > 4 || enemy.archetype === 'boss') {
    ctx.fillStyle = enemy.archetype === 'boss' ? '#4c1d95' : '#fffdf8'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.5
    roundedRect(ctx, -textWidth / 2, -12, textWidth, 24, 7)
    ctx.fill()
    ctx.stroke()
  }
  ctx.fillStyle = enemy.archetype === 'boss' ? '#ffffff' : INK
  ctx.fillText(text, 0, 1)

  // Boss crown
  if (enemy.archetype === 'boss') {
    ctx.beginPath()
    ctx.moveTo(-18, -baseRadius - 5)
    ctx.lineTo(-13, -baseRadius - 22)
    ctx.lineTo(-4, -baseRadius - 10)
    ctx.lineTo(0, -baseRadius - 25)
    ctx.lineTo(5, -baseRadius - 10)
    ctx.lineTo(14, -baseRadius - 22)
    ctx.lineTo(18, -baseRadius - 5)
    ctx.closePath()
    ctx.fillStyle = '#facc15'
    ctx.fill()
    ctx.strokeStyle = INK
    ctx.lineWidth = 3
    ctx.stroke()
  }

  ctx.restore()
}

function drawProjectile(ctx: CanvasRenderingContext2D, projectile: ProjectileInstance): void {
  const stageDef = TOWER_STAGES[projectile.towerStage]
  const angle = Math.atan2(
    projectile.position.y - projectile.origin.y,
    projectile.position.x - projectile.origin.x,
  )
  ctx.save()
  ctx.translate(projectile.position.x, projectile.position.y)
  ctx.rotate(angle)
  // Trail
  ctx.strokeStyle = `${stageDef.color}88`
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.moveTo(-18, 0)
  ctx.lineTo(0, 0)
  ctx.stroke()

  ctx.fillStyle = stageDef.accentColor
  ctx.strokeStyle = INK
  ctx.lineWidth = 2.5
  roundedRect(ctx, -7, -5, 16, 10, 4)
  ctx.fill()
  ctx.stroke()
  ctx.restore()
}

function drawComicStar(ctx: CanvasRenderingContext2D, radius: number, points = 8): void {
  ctx.beginPath()
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.52
    const a = (i * Math.PI) / points
    const px = Math.cos(a) * r
    const py = Math.sin(a) * r
    if (i === 0) ctx.moveTo(px, py)
    else ctx.lineTo(px, py)
  }
  ctx.closePath()
}

function drawEffect(ctx: CanvasRenderingContext2D, effect: EffectInstance): void {
  const maxMs = effect.maxMs ?? 600
  const progress = 1 - Math.min(1, Math.max(0, effect.remainingMs / maxMs))
  const alpha = Math.min(1, Math.max(0.15, (effect.remainingMs / maxMs) * 1.4))
  ctx.save()
  ctx.globalAlpha = alpha
  ctx.translate(effect.position.x, effect.position.y - progress * 24)

  if (effect.kind === 'blizzard') {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.25)'
    ctx.fillRect(-500, -300, CANVAS_WIDTH, CANVAS_HEIGHT)
  } else if (effect.kind === 'simplify') {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.22)'
    ctx.fillRect(-500, -300, CANVAS_WIDTH, CANVAS_HEIGHT)
  } else if (effect.kind === 'error') {
    ctx.strokeStyle = '#e11d48'
    ctx.lineWidth = 5
    ctx.beginPath()
    ctx.moveTo(-16, -16)
    ctx.lineTo(16, 16)
    ctx.moveTo(16, -16)
    ctx.lineTo(-16, 16)
    ctx.stroke()
  } else {
    ctx.fillStyle = effect.color ?? '#facc15'
    ctx.strokeStyle = INK
    ctx.lineWidth = 2.5
    drawComicStar(ctx, 18 + progress * 10, 7)
    ctx.fill()
    ctx.stroke()
  }

  if (effect.text) {
    ctx.font = '900 18px "Fredoka", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.strokeStyle = INK
    ctx.lineWidth = 5
    ctx.strokeText(effect.text, 0, -24)
    ctx.fillStyle = '#ffffff'
    ctx.fillText(effect.text, 0, -24)
  }
  ctx.restore()
}

function drawPlacementPreview(ctx: CanvasRenderingContext2D, options: RenderOptions): void {
  if (!options.placementFamily || !options.placementPosition) return
  const valid = options.placementValid === true
  const family = TOWER_FAMILIES[options.placementFamily]
  const { x, y } = options.placementPosition

  ctx.save()
  ctx.beginPath()
  ctx.arc(x, y, family.range, 0, Math.PI * 2)
  ctx.fillStyle = valid ? 'rgba(22, 163, 74, 0.16)' : 'rgba(225, 29, 72, 0.2)'
  ctx.fill()
  ctx.setLineDash([8, 6])
  ctx.strokeStyle = valid ? '#16a34a' : '#e11d48'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.setLineDash([])

  ctx.globalAlpha = 0.85
  ctx.beginPath()
  ctx.arc(x, y, 25, 0, Math.PI * 2)
  ctx.fillStyle = valid ? family.color : '#e11d48'
  ctx.fill()
  ctx.strokeStyle = INK
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.fillStyle = '#ffffff'
  ctx.font = '900 24px "Fredoka", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(family.operator, x, y + 1)
  ctx.restore()
}

function drawKeyboardCursor(ctx: CanvasRenderingContext2D, point: Point): void {
  ctx.save()
  ctx.setLineDash([5, 4])
  ctx.strokeStyle = INK
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.arc(point.x, point.y, 24, 0, Math.PI * 2)
  ctx.moveTo(point.x - 32, point.y)
  ctx.lineTo(point.x + 32, point.y)
  ctx.moveTo(point.x, point.y - 32)
  ctx.lineTo(point.x, point.y + 32)
  ctx.stroke()
  ctx.restore()
}

export function renderGameFrame(
  ctx: CanvasRenderingContext2D,
  state: GameState,
  options: RenderOptions,
): void {
  drawBackground(ctx, state.map.themeId)
  for (const deco of state.map.decorations ?? []) {
    drawSchoolProp(ctx, deco, false)
  }
  drawPaths(ctx, state.map, state.elapsedMs, state.lives)
  for (const obstacle of state.map.obstacles) {
    drawSchoolProp(ctx, obstacle, true)
  }
  for (const tower of state.towers) {
    drawTower(ctx, tower, tower.id === options.selectedTowerId, state.elapsedMs)
  }
  for (const projectile of state.projectiles) {
    drawProjectile(ctx, projectile)
  }
  for (const enemy of state.enemies) {
    drawEnemy(ctx, enemy, state.elapsedMs)
  }
  for (const effect of state.effects) {
    drawEffect(ctx, effect)
  }
  drawPlacementPreview(ctx, options)
  if (options.keyboardCursor) {
    drawKeyboardCursor(ctx, options.keyboardCursor)
  }
}

export function renderMapPreview(ctx: CanvasRenderingContext2D, map: GameMap): void {
  drawBackground(ctx, map.themeId)
  for (const deco of map.decorations ?? []) {
    drawSchoolProp(ctx, deco, false)
  }
  drawPaths(ctx, map, 0, 100)
  for (const obstacle of map.obstacles) {
    drawSchoolProp(ctx, obstacle, true)
  }
}
