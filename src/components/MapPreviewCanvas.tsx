import { useEffect, useRef } from 'react'
import type { GameMap } from '../data'
import { CANVAS_HEIGHT, CANVAS_WIDTH, renderMapPreview } from '../engine/renderer'

export interface MapPreviewCanvasProps {
  map: GameMap
  className?: string
}

export function MapPreviewCanvas({ map, className }: MapPreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(canvas.width / CANVAS_WIDTH, 0, 0, canvas.height / CANVAS_HEIGHT, 0, 0)
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    renderMapPreview(ctx, map)
  }, [map])

  return (
    <canvas
      ref={canvasRef}
      width={500}
      height={300}
      aria-hidden="true"
      className={className}
      style={{
        display: 'block',
        width: '100%',
        aspectRatio: `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
      }}
    />
  )
}
