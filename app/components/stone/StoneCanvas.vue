<script setup lang="ts">
import type { StoneFit, StoneMotion, StoneRenderer } from '~/utils/stoneRenderer'
import { createStoneRenderer, loadImage, loadStoneData } from '~/utils/stoneRenderer'

const props = withDefaults(defineProps<{
  dataset: string
  image: string
  ghost?: string
  label: string
  fit?: StoneFit
  motion?: StoneMotion
  eager?: boolean
}>(), {
  ghost: undefined,
  fit: 'cover',
  motion: () => ({}),
  eager: false,
})

const emit = defineEmits<{
  ready: [renderer: StoneRenderer]
}>()

const canvasEl = ref<HTMLCanvasElement | null>(null)
const renderer = shallowRef<StoneRenderer | null>(null)

let progress = 0
let disposed = false
let resizeObserver: ResizeObserver | undefined
let intersectionObserver: IntersectionObserver | undefined
let assets: Promise<[Awaited<ReturnType<typeof loadStoneData>>, HTMLImageElement, HTMLImageElement | undefined]> | undefined

function loadAssets() {
  assets ??= Promise.all([
    loadStoneData(props.dataset),
    loadImage(props.image),
    props.ghost ? loadImage(props.ghost) : Promise.resolve(undefined),
  ])
  return assets
}

async function build() {
  const canvas = canvasEl.value
  if (!canvas) return
  const [data, image, ghost] = await loadAssets()
  if (disposed) return
  renderer.value?.destroy()
  const ground = getComputedStyle(canvas).getPropertyValue('--c-bg-deep').trim() || undefined
  const created = createStoneRenderer(canvas, {
    ...props.motion,
    image,
    ghost,
    pieces: data.pieces,
    fit: props.fit,
    ground,
  })
  created.render(progress)
  renderer.value = created
  emit('ready', created)
}

function render(p: number) {
  progress = p
  renderer.value?.render(p)
}

function start() {
  build().catch((error: unknown) => {
    console.error(error)
  })
}

onMounted(() => {
  const canvas = canvasEl.value
  if (!canvas) return

  resizeObserver = new ResizeObserver(() => renderer.value?.resize())
  resizeObserver.observe(canvas)

  if (props.eager) {
    start()
    return
  }

  intersectionObserver = new IntersectionObserver((entries) => {
    if (!entries.some(entry => entry.isIntersecting)) return
    intersectionObserver?.disconnect()
    start()
  }, { rootMargin: '100% 0px' })
  intersectionObserver.observe(canvas)
})

watch(() => props.motion, () => {
  if (renderer.value) start()
}, { deep: true })

onBeforeUnmount(() => {
  disposed = true
  resizeObserver?.disconnect()
  intersectionObserver?.disconnect()
  renderer.value?.destroy()
  renderer.value = null
})

defineExpose({
  render,
  renderer,
  placedCount: (p: number) => renderer.value?.placedCount(p) ?? 0,
  bandDone: () => renderer.value?.bandDone() ?? [],
})
</script>

<template>
  <canvas
    ref="canvasEl"
    class="stone-canvas"
    role="img"
    :aria-label="label"
  />
</template>

<style scoped>
.stone-canvas {
  display: block;
  width: 100%;
  height: 100%;
}
</style>
