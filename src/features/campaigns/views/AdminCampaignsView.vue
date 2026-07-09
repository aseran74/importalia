<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import CampaignStatusBadge from '@/features/campaigns/components/CampaignStatusBadge.vue'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'
import type { CampaignFilters } from '@/types/campaign.types'

type AdminTab = 'active' | 'finalized'

const campaignStore = useCampaignStore()
const { formatEur } = useCurrencyFormat()

const activeTab = ref<AdminTab>('active')

const filters = computed<CampaignFilters>(() => ({
  adminFinalized: activeTab.value === 'finalized',
  sortBy: 'createdAt',
  sortOrder: 'desc',
  page: 1,
  limit: 50,
}))

function load(): void {
  void campaignStore.fetchCampaigns(filters.value)
}

watch(activeTab, load)

onMounted(load)
</script>

<template>
  <section class="space-y-6">
    <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
      <p class="text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">
        Panel administrador
      </p>
      <h1 class="mt-2 text-3xl font-bold text-white">Campañas</h1>
      <p class="mt-2 max-w-2xl text-slate-300">
        Gestiona campañas activas o revisa las que has marcado como finalizadas.
      </p>

      <div class="mt-6 inline-flex rounded-xl border border-white/10 bg-slate-950/70 p-1">
        <button
          type="button"
          class="rounded-lg px-4 py-2 text-sm font-semibold transition"
          :class="
            activeTab === 'active'
              ? 'bg-amber-400 text-slate-950'
              : 'text-slate-400 hover:text-white'
          "
          @click="activeTab = 'active'"
        >
          Activas
        </button>
        <button
          type="button"
          class="rounded-lg px-4 py-2 text-sm font-semibold transition"
          :class="
            activeTab === 'finalized'
              ? 'bg-amber-400 text-slate-950'
              : 'text-slate-400 hover:text-white'
          "
          @click="activeTab = 'finalized'"
        >
          Finalizadas
        </button>
      </div>
    </div>

    <div v-if="campaignStore.loading" class="h-80 animate-pulse rounded-3xl bg-white/10" />

    <div
      v-else-if="campaignStore.error"
      class="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
    >
      {{ campaignStore.error }}
    </div>

    <div
      v-else
      class="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/50 shadow-2xl shadow-black/20"
    >
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-white/10 text-sm">
          <thead class="bg-white/5 text-left text-xs uppercase tracking-wide text-slate-400">
            <tr>
              <th class="px-4 py-3 font-semibold">Campaña</th>
              <th class="px-4 py-3 font-semibold">Estado</th>
              <th class="px-4 py-3 font-semibold">Precio</th>
              <th class="px-4 py-3 font-semibold">Grupo</th>
              <th class="px-4 py-3 text-right font-semibold">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-white/10">
            <tr v-for="campaign in campaignStore.campaigns" :key="campaign.id">
              <td class="px-4 py-4">
                <p class="font-semibold text-white">{{ campaign.title }}</p>
                <p class="mt-1 text-xs text-slate-500">{{ campaign.category }}</p>
                <p
                  v-if="campaign.adminFinalized"
                  class="mt-1 text-xs font-semibold uppercase tracking-wide text-amber-300"
                >
                  Finalizada por admin
                </p>
              </td>
              <td class="px-4 py-4">
                <CampaignStatusBadge :status="campaign.status" />
              </td>
              <td class="px-4 py-4 font-medium text-slate-200">
                {{ formatEur(campaign.unitPriceEur) }}
              </td>
              <td class="px-4 py-4 text-slate-300">
                {{ campaign.currentUnits }} / {{ campaign.minUnits }} uds
              </td>
              <td class="px-4 py-4">
                <div class="flex justify-end gap-2">
                  <RouterLink
                    :to="`/campaigns/${campaign.id}`"
                    class="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-slate-300 transition hover:bg-white/10 hover:text-white"
                  >
                    Ver
                  </RouterLink>
                  <RouterLink
                    :to="`/campaigns/${campaign.id}/edit`"
                    class="rounded-lg bg-amber-400 px-3 py-2 text-xs font-bold text-slate-950 transition hover:bg-amber-300"
                  >
                    Editar
                  </RouterLink>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p v-if="campaignStore.campaigns.length === 0" class="px-4 py-10 text-center text-slate-400">
        {{
          activeTab === 'finalized'
            ? 'No hay campañas finalizadas.'
            : 'No hay campañas activas para administrar.'
        }}
      </p>
    </div>
  </section>
</template>
