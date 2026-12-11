import { backOut } from './easing'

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

export type StoneFit = 'cover' | 'contain'

export type StoneCrop = [x: number, y: number, width: number, height: number]

export interface StoneMotion {
  span?: number
  dur?: number
  drop?: [number, number]
  rot?: number
  dx?: number
  scaleFrom?: number
  seed?: number
  introCount?: number
  introScroll?: number
  reveal?: [number, number]
  revealBase?: number
}

export interface StoneRendererOptions extends StoneMotion {
  image: HTMLImageElement
  ghost?: HTMLImageElement
  pieces: StonePiece[]
  fit: StoneFit
  crop?: StoneCrop
  ground?: string
}

export interface StoneRenderer {
  render: (p: number, intro?: number) => void
  resize: () => void
  destroy: () => void
  placedCount: (p: number, intro?: number) => number
  bandDone: () => number[]
}

interface Sprite {
  canvas: HTMLCanvasElement
  x: number
  y: number
  w: number
  h: number
  cx: number
  cy: number
}

interface PieceMotion {
  start: number
  drop: number
  rot: number
  dx: number
}

interface Mapping {
  width: number
  height: number
  dpr: number
  x: number
  y: number
  w: number
  h: number
}

const DEG = Math.PI / 180
const SEED_MOD = 2147483647
const INTRO_SPREAD = 0.75

export function seededRandom(seed: number): () => number {
  let s = seed % SEED_MOD
  if (s <= 0) s += SEED_MOD - 1
  return () => {
    s = (s * 16807) % SEED_MOD
    return (s - 1) / (SEED_MOD - 1)
  }
}

function smooth(context: CanvasRenderingContext2D) {
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v
}

export function createStoneRenderer(canvas: HTMLCanvasElement, options: StoneRendererOptions): StoneRenderer {
  const {
    image,
    ghost,
    pieces,
    fit,
    crop = [0, 0, 1, 1],
    span = 0.6,
    dur = 0.06,
    drop = [260, 520],
    rot = 50,
    dx = 60,
    scaleFrom = 0.8,
    seed = 20261209,
    introCount = 0,
    introScroll = 0.1,
    ground = '#0F0D0B',
    reveal,
    revealBase = 0,
  } = options

  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas 2D context is not available')
  const ctx = context

  const count = pieces.length
  const intros = Math.min(introCount, count)

  function scheduleStart(i: number): number {
    if (intros <= 0 || intros >= count) return count > 1 ? (i / count) * span : 0
    if (i < intros) return (i / intros) * introScroll
    return introScroll + ((i - intros) / (count - intros)) * (span - introScroll)
  }
  const random = seededRandom(seed)
  const motion: PieceMotion[] = pieces.map((_, i) => ({
    start: scheduleStart(i),
    drop: drop[0] + (drop[1] - drop[0]) * random(),
    rot: (random() - 0.5) * rot * DEG,
    dx: (random() * 2 - 1) * dx,
  }))

  const bandEnds: number[] = []
  pieces.forEach((piece, i) => {
    if (piece.band === undefined) return
    const end = motion[i]!.start + dur
    bandEnds[piece.band] = Math.max(bandEnds[piece.band] ?? 0, end)
  })
  const finishedAt = (count > 0 ? motion[count - 1]!.start : 0) + dur
  const completeAt = reveal ? Math.max(finishedAt, reveal[1]) : finishedAt

  let map: Mapping = { width: 0, height: 0, dpr: 1, x: 0, y: 0, w: 0, h: 0 }
  let sprites: Sprite[] = []
  let surroundings: HTMLCanvasElement | null = null
  let lastP = 0
  let lastIntro = 0

  function measure(): Mapping {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const iw = image.naturalWidth || 1
    const ih = image.naturalHeight || 1
    const [cx, cy, cw, ch] = crop
    const rw = iw * cw
    const rh = ih * ch
    const scale = fit === 'cover'
      ? Math.max(width / rw, height / rh)
      : Math.min(width / rw, height / rh)
    return {
      width,
      height,
      dpr,
      x: (width - rw * scale) / 2 - cx * iw * scale,
      y: (height - rh * scale) / 2 - cy * ih * scale,
      w: iw * scale,
      h: ih * scale,
    }
  }

  function buildSprite(piece: StonePiece): Sprite {
    const pts = piece.p.map(([nx, ny]) => [map.x + nx * map.w, map.y + ny * map.h] as const)
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const [x, y] of pts) {
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
    const x = Math.floor(minX) - 1
    const y = Math.floor(minY) - 1
    const w = Math.ceil(maxX) + 1 - x
    const h = Math.ceil(maxY) + 1 - y

    const sprite = document.createElement('canvas')
    sprite.width = Math.max(1, Math.ceil(w * map.dpr))
    sprite.height = Math.max(1, Math.ceil(h * map.dpr))
    const sctx = sprite.getContext('2d')
    if (sctx) {
      smooth(sctx)
      sctx.scale(map.dpr, map.dpr)
      sctx.translate(-x, -y)
      sctx.beginPath()
      pts.forEach(([px, py], i) => (i === 0 ? sctx.moveTo(px, py) : sctx.lineTo(px, py)))
      sctx.closePath()
      sctx.clip()
      sctx.drawImage(image, map.x, map.y, map.w, map.h)
    }

    return {
      canvas: sprite,
      x,
      y,
      w,
      h,
      cx: map.x + piece.c[0] * map.w,
      cy: map.y + piece.c[1] * map.h,
    }
  }

  function buildSurroundings(): HTMLCanvasElement | null {
    if (!reveal || ghost) return null
    const layer = document.createElement('canvas')
    layer.width = canvas.width
    layer.height = canvas.height
    const lctx = layer.getContext('2d')
    if (!lctx) return null
    smooth(lctx)
    lctx.scale(map.dpr, map.dpr)
    lctx.drawImage(image, map.x, map.y, map.w, map.h)
    lctx.globalCompositeOperation = 'destination-out'
    lctx.beginPath()
    for (const piece of pieces) {
      piece.p.forEach(([nx, ny], i) => {
        const x = map.x + nx * map.w
        const y = map.y + ny * map.h
        if (i === 0) lctx.moveTo(x, y)
        else lctx.lineTo(x, y)
      })
      lctx.closePath()
    }
    lctx.fill()
    return layer
  }

  function releaseSprites() {
    for (const sprite of sprites) {
      sprite.canvas.width = 0
      sprite.canvas.height = 0
    }
    sprites = []
    if (surroundings) {
      surroundings.width = 0
      surroundings.height = 0
      surroundings = null
    }
  }

  function resize() {
    map = measure()
    canvas.width = Math.max(1, Math.round(map.width * map.dpr))
    canvas.height = Math.max(1, Math.round(map.height * map.dpr))
    releaseSprites()
    if (map.width > 0 && map.height > 0) {
      sprites = pieces.map(buildSprite)
      surroundings = buildSurroundings()
    }
    render(lastP, lastIntro)
  }

  function drawBackground(p: number) {
    if (reveal) {
      ctx.fillStyle = ground
      ctx.fillRect(0, 0, map.width, map.height)
      const t = clamp01((p - reveal[0]) / (reveal[1] - reveal[0]))
      const alpha = revealBase + (1 - revealBase) * t
      if (alpha > 0) {
        ctx.globalAlpha = alpha
        if (ghost) ctx.drawImage(ghost, map.x, map.y, map.w, map.h)
        else if (surroundings) ctx.drawImage(surroundings, 0, 0, map.width, map.height)
        ctx.globalAlpha = 1
      }
      return
    }
    if (ghost) {
      ctx.drawImage(ghost, map.x, map.y, map.w, map.h)
    }
    else {
      ctx.fillStyle = ground
      ctx.fillRect(0, 0, map.width, map.height)
    }
  }

  function pieceT(i: number, p: number, intro: number): number {
    const t = clamp01((p - motion[i]!.start) / dur)
    if (i >= introCount || intro <= 0) return t
    const introT = clamp01((intro - (i / introCount) * INTRO_SPREAD) / (1 - INTRO_SPREAD))
    return Math.max(t, introT)
  }

  function render(p: number, intro = 0) {
    lastP = p
    lastIntro = intro
    if (sprites.length !== count) return
    const { dpr } = map
    smooth(ctx)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
    ctx.clearRect(0, 0, map.width, map.height)

    if (p >= completeAt) {
      ctx.drawImage(image, map.x, map.y, map.w, map.h)
      return
    }

    drawBackground(p)

    for (let i = 0; i < count; i++) {
      const m = motion[i]!
      const t = pieceT(i, p, intro)
      if (t <= 0) {
        if (i >= introCount) break
        continue
      }
      const s = sprites[i]!
      if (t >= 1) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.globalAlpha = 1
        ctx.drawImage(s.canvas, s.x, s.y, s.w, s.h)
        continue
      }
      const e = backOut(t)
      const settled = Math.min(e, 1)
      const scale = scaleFrom + (1 - scaleFrom) * settled
      const angle = m.rot * (1 - e)
      const cos = Math.cos(angle) * scale
      const sin = Math.sin(angle) * scale
      const tx = s.cx + m.dx * (1 - settled)
      const ty = s.cy - m.drop * (1 - e)
      ctx.setTransform(
        dpr * cos,
        dpr * sin,
        -dpr * sin,
        dpr * cos,
        dpr * (tx - cos * s.cx + sin * s.cy),
        dpr * (ty - sin * s.cx - cos * s.cy),
      )
      ctx.globalAlpha = Math.min(1, t * 4)
      ctx.drawImage(s.canvas, s.x, s.y, s.w, s.h)
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.globalAlpha = 1
  }

  function placedCount(p: number, intro = 0): number {
    let placed = 0
    for (let i = 0; i < count; i++) {
      if (pieceT(i, p, intro) >= 1) placed++
      else if (i >= introCount) break
    }
    return placed
  }

  function destroy() {
    releaseSprites()
    canvas.width = 0
    canvas.height = 0
  }

  resize()

  return {
    render,
    resize,
    destroy,
    placedCount,
    bandDone: () => bandEnds.slice(),
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  const img = new Image()
  img.decoding = 'async'
  img.src = src
  return img.decode().then(() => img)
}

export async function loadStoneData(url: string): Promise<StoneData> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to load ${url}: ${response.status}`)
  return response.json() as Promise<StoneData>
}
