<script setup lang="ts">
import { reactive, watch } from 'vue'
import AppIcon from '@/shared/components/AppIcon.vue'
import type {
  CampaignCategory,
  CampaignFilters,
  CampaignStatus,
} from '@/types/campaign.types'

const props = defineProps<{
  modelValue: CampaignFilters
}>()

const emit = defineEmits<{
  'update:modelValue': [filters: CampaignFilters]
  change: [filters: CampaignFilters]
}>()

const categories: { value: CampaignCategory | ''; label: string }[] = [
  { value: '', label: 'Todas las categorías' },
  { value: 'electronics', label: 'Electrónica' },
  { value: 'clothing', label: 'Ropa' },
  { value: 'home', label: 'Hogar' },
  { value: 'beauty', label: 'Belleza' },
  { value: 'toys', label: 'Juguetes' },
  { value: 'sports', label: 'Deportes' },
  { value: 'automotive', label: 'Motor' },
  { value: 'tools', label: 'Herramientas' },
  { value: 'food', label: 'Alimentación' },
  { value: 'other', label: 'Otros' },
]

const statuses: { value: CampaignStatus | ''; label: string }[] = [
  { value: '', label: 'Todos los estados' },
  { value: 'open', label: 'Abiertas' },
  { value: 'funded', label: 'Financiadas' },
  { value: 'ordered', label: 'Pedidas' },
  { value: 'shipped', label: 'En tránsito' },
  { value: 'delivered', label: 'Entregadas' },
]

const sortOptions: { value: string; label: string }[] = [
  { value: 'createdAt:desc', label: 'Más recientes' },
  { value: 'deadline:asc', label: 'Cierran antes' },
  { value: 'unitPriceEur:asc', label: 'Precio: menor a mayor' },
  { value: 'unitPriceEur:desc', label: 'Precio: mayor a menor' },
  { value: 'currentUnits:desc', label: 'Más populares' },
]

const local = reactive({
  search: props.modelValue.search ?? '',
  category: (props.modelValue.category ?? '') as CampaignCategory | '',
  status: (props.modelValue.status ?? '') as CampaignStatus | '',
  sort: `${props.modelValue.sortBy ?? 'createdAt'}:${props.modelValue.sortOrder ?? 'desc'}`,
})

function emitChange(): void {
  const [sortBy, sortOrder] = local.sort.split(':') as [
    NonNullable<CampaignFilters['sortBy']>,
    NonNullable<CampaignFilters['sortOrder']>,
  ]

  const filters: CampaignFilters = {
    ...props.modelValue,
    search: local.search.trim() || undefined,
    category: local.category || undefined,
    status: local.status || undefined,
    sortBy,
    sortOrder,
    page: 1,
  }

  emit('update:modelValue', filters)
  emit('change', filters)
}

let searchTimer: ReturnType<typeof setTimeout> | null = null
watch(
  () => local.search,
  () => {
    if (searchTimer) clearTimeout(searchTimer)
    searchTimer = setTimeout(emitChange, 350)
  },
)

function reset(): void {
  local.search = ''
  local.category = ''
  local.status = ''
  local.sort = 'createdAt:desc'
  emitChange()
}
</script>

<template>
  <div class="rounded-2xl border border-white/10 bg-slate-900/80 p-4 shadow-2xl shadow-black/20 backdrop-blur">
    <div class="grid gap-3 md:grid-cols-12">
      <div class="relative md:col-span-5">
        <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500">
          <AppIcon name="search" class="h-4 w-4" />
        </span>
        <input
          v-model="local.search"
          type="search"
          placeholder="Buscar campañas..."
          class="w-full rounded-xl border border-white/10 bg-slate-950/80 py-2.5 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/20"
        />
      </div>

      <select
        v-model="local.category"
        class="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/20 md:col-span-3"
        @change="emitChange"
      >
        <option v-for="cat in categories" :key="cat.value" :value="cat.value">
          {{ cat.label }}
        </option>
      </select>

      <select
        v-model="local.status"
        class="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/20 md:col-span-2"
        @change="emitChange"
      >
        <option v-for="status in statuses" :key="status.value" :value="status.value">
          {{ status.label }}
        </option>
      </select>

      <select
        v-model="local.sort"
        class="rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/20 md:col-span-2"
        @change="emitChange"
      >
        <option v-for="option in sortOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </option>
      </select>
    </div>

    <div class="mt-3 flex justify-end">
      <button
        type="button"
        class="text-xs font-semibold text-slate-400 transition hover:text-amber-300"
        @click="reset"
      >
        Limpiar filtros
      </button>
    </div>
  </div>
</template>
