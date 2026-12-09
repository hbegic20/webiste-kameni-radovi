export const MOTION_QUERIES = {
  desktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
  mobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
  reduced: '(prefers-reduced-motion: reduce)',
} as const

export function useMotionPrefs() {
  const reduced = ref(false)
  const mobile = ref(false)

  onMounted(() => {
    reduced.value = window.matchMedia(MOTION_QUERIES.reduced).matches
    mobile.value = window.matchMedia('(max-width: 767px)').matches
  })

  return { reduced, mobile }
}
