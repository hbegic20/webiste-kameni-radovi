import { gsap } from 'gsap'
import type { Ref } from 'vue'

export function useGsap(scope: Ref<HTMLElement | null>, setup: (mm: gsap.MatchMedia) => void) {
  let mm: gsap.MatchMedia | undefined

  onMounted(() => {
    mm = gsap.matchMedia(scope.value ?? undefined)
    setup(mm)
  })

  onBeforeUnmount(() => {
    mm?.revert()
  })
}
