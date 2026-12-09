export type Point = [number, number]

export interface StonePiece {
  p: Point[]
  c: Point
  band?: number
}

export interface StoneData {
  image: string
  ghost?: string
  size: [number, number]
  order: string
  bands?: string[]
  points?: Record<string, Point>
  pieces: StonePiece[]
}

export interface StoneRendererOptions {
  image: HTMLImageElement
  ghost?: HTMLImageElement
  pieces: StonePiece[]
  fit: 'cover' | 'contain'
  span?: number
  dur?: number
  drop?: [number, number]
  rot?: number
  dx?: number
  scaleFrom?: number
}

export interface StoneRenderer {
  render: (p: number) => void
  resize: () => void
  destroy: () => void
  placedCount: (p: number) => number
  bandDone: () => number[]
}

export function createStoneRenderer(_canvas: HTMLCanvasElement, _options: StoneRendererOptions): StoneRenderer {
  return {
    render: () => {},
    resize: () => {},
    destroy: () => {},
    placedCount: () => 0,
    bandDone: () => [],
  }
}
