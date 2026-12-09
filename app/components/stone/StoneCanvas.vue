<script setup lang="ts">
import type { StonePiece } from '~/utils/stoneRenderer'

defineProps<{
  dataset: StonePiece[]
  progress: number
  fit?: 'cover' | 'contain'
}>()
</script>

<template>
  <canvas class="stone-canvas" />
</template>
