<script setup lang="ts">
const head = useLocaleHead()

let teardownLenis: (() => void) | undefined

onMounted(() => {
  teardownLenis = setupLenis()
})

onBeforeUnmount(() => {
  teardownLenis?.()
})

useHead(() => ({
  htmlAttrs: { lang: head.value.htmlAttrs?.lang },
  link: [...(head.value.link ?? [])],
  meta: [...(head.value.meta ?? [])],
}))
</script>

<template>
  <div>
    <NuxtRouteAnnouncer />
    <SiteNav />
    <NuxtPage />
    <SiteFooter />
    <MobileCallBar />
    <HammerCursor />
  </div>
</template>
