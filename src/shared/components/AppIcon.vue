<script setup lang="ts">
import { computed } from 'vue'

type IconName =
  | 'campaigns'
  | 'orders'
  | 'my-campaigns'
  | 'plus'
  | 'menu'
  | 'close'
  | 'logout'
  | 'user'
  | 'search'
  | 'box'
  | 'chevron-down'

const props = defineProps<{
  name: IconName
  class?: string
}>()

const paths: Record<IconName, string> = {
  campaigns: 'M3 7h18M3 12h18M3 17h18',
  orders:
    'M16 11V7a4 4 0 0 0-8 0v4M5 9h14l1 12H4L5 9z',
  'my-campaigns':
    'M9 17v-6h6v6M5 21V7l7-4 7 4v14H5z',
  plus: 'M12 5v14M5 12h14',
  menu: 'M4 6h16M4 12h16M4 18h16',
  close: 'M6 6l12 12M18 6L6 18',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  user: 'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21v-1a6 6 0 0 1 12 0v1',
  search: 'M21 21l-4.35-4.35M11 19a8 8 0 1 1 0-16 8 8 0 0 1 0 16z',
  box: 'M21 16V8l-9-5-9 5v8l9 5 9-5zM3.3 7.3 12 12l8.7-4.7M12 22V12',
  'chevron-down': 'M6 9l6 6 6-6',
}

const d = computed(() => paths[props.name])
</script>

<template>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    :class="props.class ?? 'h-5 w-5'"
  >
    <path :d="d" />
  </svg>
</template>
