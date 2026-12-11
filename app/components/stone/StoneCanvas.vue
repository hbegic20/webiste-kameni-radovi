<script setup lang="ts">
import type { StoneCrop, StoneFit, StoneMotion, StoneRenderer } from '~/utils/stoneRenderer'
import { createStoneRenderer, loadImage, loadStoneData } from '~/utils/stoneRenderer'

const props = withDefaults(defineProps<{
  dataset: string
  image: string
  ghost?: string
  label: string
  fit?: StoneFit
  crop?: StoneCrop
  motion?: StoneMotion
  eager?: boolean
}>(), {
  ghost: undefined,
  fit: 'cover',
  crop: undefined,
  motion: () => ({}),
  eager: false,
})

const emit = defineEmits<{
  ready: [renderer: StoneRenderer]
}>()

const canvasEl = ref<HTMLCanvasElement | null>(null)
const renderer = shallowRef<StoneRenderer | null>(null)

let progress = 0
let introProgress = 0
let disposed = false
let started = false
let buildId = 0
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
  const id = ++buildId
  const [data, image, ghost] = await loadAssets()
  if (disposed || id !== buildId) return
  renderer.value?.destroy()
  const ground = getComputedStyle(canvas).getPropertyValue('--c-bg-deep').trim() || undefined
  const created = createStoneRenderer(canvas, {
    ...props.motion,
    image,
    ghost,
    pieces: data.pieces,
    fit: props.fit,
    crop: props.crop,
    ground,
  })
  created.render(progress, introProgress)
  renderer.value = created
  emit('ready', created)
}

function render(p: number, intro = 0) {
  progress = p
  introProgress = intro
  renderer.value?.render(p, intro)
}

function start() {
  started = true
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

watch(() => [props.motion, props.crop, props.fit], () => {
  if (started) start()
}, { deep: true })

watch(() => [props.dataset, props.image, props.ghost], () => {
  assets = undefined
  if (started) start()
})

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
  placedCount: (p: number, intro = 0) => renderer.value?.placedCount(p, intro) ?? 0,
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
