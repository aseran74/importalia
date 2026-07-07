<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  current: number
  min: number
  max?: number
}>()

const progress = computed(() => {
  if (props.min <= 0) {
    return 0
  }

  return Math.min(100, Math.round((props.current / props.min) * 100))
})

const isFunded = computed(() => props.current >= props.min)

const progressLabel = computed(() => {
  if (props.max) {
    return `${props.current} / ${props.min} mín. (${props.max} máx.)`
  }

  return `${props.current} / ${props.min} unidades`
})
</script>

<template>
  <div class="space-y-2">
    <div class="flex items-center justify-between text-sm">
      <span class="font-medium text-slate-700">Progreso</span>
      <span :class="isFunded ? 'text-emerald-600' : 'text-slate-600'">
        {{ progressLabel }}
      </span>
    </div>

    <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
      <div
        class="h-full rounded-full transition-all duration-500"
        :class="isFunded ? 'bg-emerald-500' : 'bg-indigo-500'"
        :style="{ width: `${progress}%` }"
      />
    </div>

    <p class="text-xs text-slate-500">
      {{ isFunded ? '¡Mínimo alcanzado!' : `Faltan ${Math.max(0, min - current)} unidades` }}
    </p>
  </div>
</template>
