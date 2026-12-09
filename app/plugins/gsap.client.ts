import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'

export default defineNuxtPlugin((nuxtApp) => {
  gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin)

  nuxtApp.hook('app:mounted', () => {
    document.fonts.ready.then(() => ScrollTrigger.refresh())
  })
})
