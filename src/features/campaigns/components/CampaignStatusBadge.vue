<script setup lang="ts">
import { computed } from 'vue'
import type { CampaignStatus } from '../../../types/campaign.types'

const props = defineProps<{
  status: CampaignStatus
}>()

const statusConfig: Record<CampaignStatus, { label: string; className: string }> = {
  draft: { label: 'Borrador', className: 'bg-slate-100 text-slate-700' },
  open: { label: 'Abierta', className: 'bg-emerald-100 text-emerald-800' },
  funded: { label: 'Financiada', className: 'bg-sky-100 text-sky-800' },
  ordered: { label: 'Pedida', className: 'bg-indigo-100 text-indigo-800' },
  shipped: { label: 'En tránsito', className: 'bg-violet-100 text-violet-800' },
  in_customs: { label: 'En aduana', className: 'bg-amber-100 text-amber-800' },
  distributing: { label: 'Distribuyendo', className: 'bg-orange-100 text-orange-800' },
  delivered: { label: 'Entregada', className: 'bg-green-100 text-green-800' },
  cancelled: { label: 'Cancelada', className: 'bg-red-100 text-red-800' },
  disputed: { label: 'Incidencia', className: 'bg-rose-100 text-rose-800' },
}

const config = computed(() => statusConfig[props.status])
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium"
    :class="config.className"
  >
    {{ config.label }}
  </span>
</template>
