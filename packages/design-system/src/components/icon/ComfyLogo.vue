<template>
  <svg
    :class="iconClass"
    :width="size"
    :height="size"
    viewBox="0 0 1430 616"
    xmlns="http://www.w3.org/2000/svg"
    :fill="color"
  >
    <path
      d="M205 0H706V616H205A205 205 0 0 1 0 411V205A205 205 0 0 1 205 0ZM234 136H558A88 88 0 0 1 646 224V392A88 88 0 0 1 558 480H234A88 88 0 0 1 146 392V224A88 88 0 0 1 234 136Z"
      fill-rule="evenodd"
      opacity="0.82"
    />
    <path
      d="M646 0H868L1258 390V0H1430V616H1242L832 206V616H646Z"
    />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'

interface Props {
  size?: number | string
  color?: string
  class?: string
  mode?: 'outline' | 'fill'
}
const {
  size = 16,
  color = 'currentColor',
  class: className
} = defineProps<Props>()
const iconClass = computed(() => className || '')
</script>
