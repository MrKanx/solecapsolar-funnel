<script setup lang="ts">
import { onMounted } from 'vue'
import { captureFbParams } from '@/utils/fbclid'
import { initMetaPixel } from '@/utils/capi'

onMounted(() => {
  captureFbParams()
  initMetaPixel()
})
</script>

<template>
  <RouterView />
</template>
