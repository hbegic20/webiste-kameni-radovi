import { gsap } from 'gsap'
import type { Ref } from 'vue'

export function useGsap(scope: Ref<HTMLElement | null>, setup: (self: gsap.Context) => void) {
  let ctx: gsap.Context | undefined

  onMounted(() => {
    ctx = gsap.context(setup, scope.value ?? undefined)
  })

  onBeforeUnmount(() => {
    ctx?.revert()
  })
}
