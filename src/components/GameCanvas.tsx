import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import type { Point, TowerFamilyId } from '../data'
import { CANVAS_HEIGHT, CANVAS_WIDTH, renderGameFrame } from '../engine/renderer'
import type { GameState } from '../engine/simulation'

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

export function GameCanvas(props: GameCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const {
    state,
    placementFamily,
    placementPosition,
    placementValid,
    selectedTowerId,
    ariaLabel,
    onBoardClick,
    onBoardHover,
  } = props
  const [keyboardPosition, setKeyboardPosition] = useState<Point>({ x: 80, y: 80 })
  const [keyboardCursorVisible, setKeyboardCursorVisible] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const draw = () => {
      const rect = canvas.getBoundingClientRect()
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const cssWidth = rect.width > 0 ? rect.width : CANVAS_WIDTH
      const cssHeight = rect.height > 0 ? rect.height : CANVAS_HEIGHT
      const pixelWidth = Math.max(1, Math.round(cssWidth * dpr))
      const pixelHeight = Math.max(1, Math.round(cssHeight * dpr))
      if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
        canvas.width = pixelWidth
        canvas.height = pixelHeight
      }

      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(canvas.width / CANVAS_WIDTH, 0, 0, canvas.height / CANVAS_HEIGHT, 0, 0)
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

      renderGameFrame(ctx, state, {
        placementFamily,
        placementPosition,
        placementValid,
        selectedTowerId,
        keyboardCursor: keyboardCursorVisible ? keyboardPosition : null,
      })
    }

    draw()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [
    state,
    placementFamily,
    placementPosition,
    placementValid,
    selectedTowerId,
    keyboardPosition,
    keyboardCursorVisible,
  ])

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
        x: Math.max(0, Math.min(CANVAS_WIDTH, keyboardPosition.x + direction.x)),
        y: Math.max(0, Math.min(CANVAS_HEIGHT, keyboardPosition.y + direction.y)),
      }
      setKeyboardPosition(next)
      setKeyboardCursorVisible(true)
      onBoardHover?.(next)
    } else if (event.key === 'Enter' && keyboardCursorVisible) {
      event.preventDefault()
      event.stopPropagation()
      onBoardClick(keyboardPosition)
    }
  }

  const toLogicalPoint = (event: ReactPointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    const rect = canvas.getBoundingClientRect()
    if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 }
    return {
      x: Math.max(0, Math.min(CANVAS_WIDTH, ((event.clientX - rect.left) / rect.width) * CANVAS_WIDTH)),
      y: Math.max(0, Math.min(CANVAS_HEIGHT, ((event.clientY - rect.top) / rect.height) * CANVAS_HEIGHT)),
    }
  }

  return (
    <canvas
      ref={canvasRef}
      width={CANVAS_WIDTH}
      height={CANVAS_HEIGHT}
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
          // Pointer capture is optional.
        }
        onBoardClick(toLogicalPoint(event))
      }}
      style={{
        display: 'block',
        width: '100%',
        aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
        touchAction: 'none',
        cursor: placementFamily ? 'crosshair' : 'pointer',
      }}
    />
  )
}
