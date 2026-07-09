<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import CampaignCard from '@/features/campaigns/components/CampaignCard.vue'
import CampaignFilters from '@/features/campaigns/components/CampaignFilters.vue'
import type { Campaign, CampaignFilters as Filters } from '@/types/campaign.types'

const campaignStore = useCampaignStore()
const router = useRouter()

const filters = ref<Filters>({
  adminFinalized: false,
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  limit: 12,
})

function load(): void {
  void campaignStore.fetchCampaigns(filters.value)
}

function handleFiltersChange(next: Filters): void {
  filters.value = { ...next, limit: filters.value.limit }
  load()
}

function goToPage(page: number): void {
  filters.value = { ...filters.value, page }
  load()
}

function handleCampaignClick(campaign: Campaign): void {
  void router.push(`/campaigns/${campaign.id}`)
}

function handleJoin(campaign: Campaign): void {
  void router.push({ path: `/campaigns/${campaign.id}`, query: { join: '1' } })
}

onMounted(load)
</script>

<template>
  <section class="space-y-7">
    <div class="overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] p-6 shadow-2xl shadow-black/30 backdrop-blur sm:p-8">
      <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div class="space-y-3">
          <p class="text-sm font-semibold uppercase tracking-[0.22em] text-amber-300">
            Compras conjuntas
          </p>
          <h1 class="max-w-2xl text-4xl font-black tracking-tight text-white sm:text-5xl">
            Campañas activas desde China
          </h1>
          <p class="max-w-2xl text-base leading-7 text-slate-300">
            Productos validados, costes compartidos y grupos abiertos para importar con menos riesgo.
            Únete antes de que se cierre el plazo.
          </p>
        </div>

        <div class="grid grid-cols-3 gap-2 rounded-2xl border border-white/10 bg-slate-950/70 p-2 text-center">
          <div class="rounded-xl bg-white/5 px-3 py-2">
            <p class="text-lg font-black text-white">{{ campaignStore.pagination.total }}</p>
            <p class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Campañas</p>
          </div>
          <div class="rounded-xl bg-white/5 px-3 py-2">
            <p class="text-lg font-black text-amber-300">{{ campaignStore.pagination.page }}</p>
            <p class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Página</p>
          </div>
          <div class="rounded-xl bg-white/5 px-3 py-2">
            <p class="text-lg font-black text-emerald-300">{{ campaignStore.pagination.limit }}</p>
            <p class="text-[10px] font-bold uppercase tracking-wide text-slate-500">Por vista</p>
          </div>
        </div>
      </div>
    </div>

    <CampaignFilters v-model="filters" @change="handleFiltersChange" />

    <div v-if="campaignStore.loading" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div v-for="index in 6" :key="index" class="h-80 animate-pulse rounded-[1.75rem] bg-white/10" />
    </div>

    <div
      v-else-if="campaignStore.error"
      class="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
    >
      {{ campaignStore.error }}
    </div>

    <div
      v-else-if="campaignStore.campaigns.length === 0"
      class="rounded-2xl border border-dashed border-white/15 bg-white/[0.04] px-6 py-12 text-center"
    >
      <p class="text-lg font-semibold text-white">No se encontraron campañas</p>
      <p class="mt-2 text-sm text-slate-400">Prueba a ajustar los filtros o la búsqueda.</p>
    </div>

    <template v-else>
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <CampaignCard
          v-for="campaign in campaignStore.campaigns"
          :key="campaign.id"
          :campaign="campaign"
          @click="handleCampaignClick"
          @join="handleJoin"
        />
      </div>

      <div
        v-if="campaignStore.pagination.totalPages > 1"
        class="flex items-center justify-center gap-2 pt-2"
      >
        <button
          type="button"
          class="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="campaignStore.pagination.page <= 1"
          @click="goToPage(campaignStore.pagination.page - 1)"
        >
          Anterior
        </button>
        <span class="px-3 text-sm text-slate-400">
          Página {{ campaignStore.pagination.page }} de {{ campaignStore.pagination.totalPages }}
        </span>
        <button
          type="button"
          class="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
          :disabled="campaignStore.pagination.page >= campaignStore.pagination.totalPages"
          @click="goToPage(campaignStore.pagination.page + 1)"
        >
          Siguiente
        </button>
      </div>
    </template>
  </section>
</template>
