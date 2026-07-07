<script setup lang="ts">
const model = defineModel<number | null>({ default: null })

defineProps<{
  readonly?: boolean
  label?: string
}>()

const stars = [1, 2, 3, 4, 5] as const

function setRating(value: number): void {
  if (model.value === value) {
    model.value = null
    return
  }
  model.value = value
}
</script>

<template>
  <div class="space-y-1.5">
    <span v-if="label" class="text-sm font-medium text-slate-700">{{ label }}</span>
    <div class="flex items-center gap-1" role="group" :aria-label="label ?? 'Valoración'">
      <button
        v-for="star in stars"
        :key="star"
        type="button"
        class="rounded p-0.5 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
        :class="readonly ? 'cursor-default' : 'cursor-pointer hover:scale-110'"
        :disabled="readonly"
        :aria-label="`${star} estrella${star > 1 ? 's' : ''}`"
        @click="setRating(star)"
      >
        <svg
          class="h-6 w-6"
          :class="(model ?? 0) >= star ? 'text-amber-400' : 'text-slate-300'"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path
            d="M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 22 12 18.77 5.82 22 7 14.14l-5-4.87 6.91-1.01L12 2z"
          />
        </svg>
      </button>
      <span v-if="model != null" class="ml-2 text-sm text-slate-600">{{ model }}/5</span>
      <span v-else-if="!readonly" class="ml-2 text-xs text-slate-400">Sin valorar</span>
    </div>
  </div>
</template>
