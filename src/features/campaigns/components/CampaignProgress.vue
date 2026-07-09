<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  current: number
  min: number
  max?: number
  containerUnits?: number
}>()

type ProgressGoal = {
  id: 'half' | 'full'
  label: string
  target: number
  tone: 'amber' | 'emerald'
}

const containerGoals = computed<ProgressGoal[]>(() => {
  if (!props.containerUnits || props.containerUnits <= 0) {
    return []
  }

  return [
    {
      id: 'half',
      label: 'Medio contenedor',
      target: Math.max(1, Math.floor(props.containerUnits / 2)),
      tone: 'amber',
    },
    {
      id: 'full',
      label: 'Contenedor entero',
      target: props.containerUnits,
      tone: 'emerald',
    },
  ]
})

const hasContainerGoals = computed(() => containerGoals.value.length > 0)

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

function goalProgress(target: number): number {
  if (target <= 0) return 0
  return Math.min(100, Math.round((props.current / target) * 100))
}

function remainingForGoal(target: number): number {
  return Math.max(0, target - props.current)
}
</script>

<template>
  <div class="space-y-3">
    <div v-if="hasContainerGoals" class="space-y-3">
      <div class="flex items-center justify-between text-sm">
        <span class="font-medium text-slate-700">Progreso del contenedor</span>
        <span class="text-slate-600">{{ current }} uds reservadas</span>
      </div>

      <div
        v-for="goal in containerGoals"
        :key="goal.id"
        class="rounded-2xl border border-slate-200 bg-slate-50 p-3"
      >
        <div class="mb-2 flex items-center justify-between gap-3 text-sm">
          <span class="font-semibold text-slate-900">{{ goal.label }}</span>
          <span
            class="shrink-0 font-medium"
            :class="current >= goal.target ? 'text-emerald-600' : 'text-slate-600'"
          >
            {{ current }} / {{ goal.target }} uds
          </span>
        </div>

        <div class="h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
          <div
            class="h-full rounded-full transition-all duration-500"
            :class="
              goal.tone === 'amber'
                ? 'bg-gradient-to-r from-amber-400 to-orange-400'
                : 'bg-gradient-to-r from-emerald-400 to-teal-500'
            "
            :style="{ width: `${goalProgress(goal.target)}%` }"
          />
        </div>

        <p class="mt-2 text-xs text-slate-500">
          {{
            remainingForGoal(goal.target) === 0
              ? `${goal.label} alcanzado`
              : `Faltan ${remainingForGoal(goal.target)} unidades`
          }}
        </p>
      </div>
    </div>

    <div v-else class="space-y-2">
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
  </div>
</template>
