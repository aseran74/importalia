<script setup lang="ts">
import { onMounted } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import CampaignCard from '@/features/campaigns/components/CampaignCard.vue'
import type { Campaign } from '@/types/campaign.types'

const authStore = useAuthStore()
const campaignStore = useCampaignStore()
const router = useRouter()

onMounted(() => {
  if (authStore.user) {
    void campaignStore.fetchCampaigns({ organizerId: authStore.user.id })
  }
})

function handleCampaignClick(campaign: Campaign): void {
  void router.push(`/campaigns/${campaign.id}`)
}
</script>

<template>
  <section class="space-y-6">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 class="text-3xl font-bold text-slate-900">Mis campañas</h1>
        <p class="mt-2 text-slate-600">Gestiona las compras conjuntas que organizas.</p>
      </div>
      <RouterLink
        to="/my-campaigns/create"
        class="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
      >
        Importar producto
      </RouterLink>
    </div>

    <div v-if="campaignStore.loading" class="grid gap-4 sm:grid-cols-2">
      <div v-for="index in 4" :key="index" class="h-80 animate-pulse rounded-2xl bg-slate-200" />
    </div>

    <div
      v-else-if="campaignStore.campaigns.length === 0"
      class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
    >
      <p class="text-lg font-semibold text-slate-900">Aún no has creado campañas</p>
      <p class="mt-2 text-sm text-slate-600">Publica tu primera compra conjunta desde China.</p>
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2">
      <CampaignCard
        v-for="campaign in campaignStore.campaigns"
        :key="campaign.id"
        :campaign="campaign"
        @click="handleCampaignClick"
      />
    </div>
  </section>
</template>
