import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

export default defineNuxtPlugin((nuxtApp) => {
  gsap.registerPlugin(ScrollTrigger)

  nuxtApp.hook('app:mounted', () => {
    document.fonts.ready.then(() => ScrollTrigger.refresh())
  })
})
