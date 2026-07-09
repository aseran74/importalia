<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import { useAddressStore } from '@/features/auth/store/useAddressStore'
import CampaignProgress from '@/features/campaigns/components/CampaignProgress.vue'
import CampaignStatusBadge from '@/features/campaigns/components/CampaignStatusBadge.vue'
import JoinCampaignModal from '@/features/orders/components/JoinCampaignModal.vue'
import StarRatingInput from '@/shared/components/StarRatingInput.vue'
import { useCountdown } from '@/shared/composables/useCountdown'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'
import type { Order } from '@/types/order.types'

const route = useRoute()
const router = useRouter()
const campaignStore = useCampaignStore()
const authStore = useAuthStore()
const addressStore = useAddressStore()
const { formatEur } = useCurrencyFormat()

const campaignId = route.params.id as string
const joinModalOpen = ref(false)

const { countdown } = useCountdown(
  () => campaignStore.currentCampaign?.deadline ?? new Date(),
)

const campaign = computed(() => campaignStore.currentCampaign)

const canJoin = computed(
  () => campaign.value?.status === 'open' && !countdown.value.isExpired,
)

const isOwner = computed(
  () => campaign.value?.organizerId === authStore.user?.id,
)

const canManageCampaign = computed(() => isOwner.value || authStore.isAdmin)

const hasSpainSalesContact = computed(() => {
  const c = campaign.value
  if (!c) return false
  return Boolean(
    c.spainSalesName || c.spainSalesPhone || c.spainSalesEmail || c.spainSalesWhatsapp,
  )
})

const hasOjeadorData = computed(() => {
  const c = campaign.value
  if (!c) return false
  return Boolean(
    c.ojeadorValidated ||
      c.ojeadorName ||
      c.ojeadorLocation ||
      c.ojeadorRating != null ||
      c.ojeadorComments,
  )
})

async function openJoinModal(): Promise<void> {
  if (!authStore.isAuthenticated) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }

  await addressStore.fetchMine()
  joinModalOpen.value = true
}

function handleJoinSuccess(_order: Order): void {
  void campaignStore.fetchById(campaignId)
  void router.push('/my-orders')
}

onMounted(async () => {
  await campaignStore.fetchById(campaignId)

  if (route.query.join === '1' && canJoin.value) {
    await openJoinModal()
  }
})
</script>

<template>
  <section class="space-y-6">
    <button
      type="button"
      class="text-sm font-medium text-slate-500 transition hover:text-slate-800"
      @click="router.back()"
    >
      ← Volver
    </button>

    <div v-if="campaignStore.loading" class="h-96 animate-pulse rounded-3xl bg-slate-200" />

    <div
      v-else-if="campaignStore.error"
      class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ campaignStore.error }}
    </div>

    <article
      v-else-if="campaign"
      class="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm"
    >
      <div class="grid gap-0 lg:grid-cols-2">
        <div class="aspect-[4/3] bg-slate-100 lg:aspect-auto lg:min-h-[28rem]">
          <img
            v-if="campaign.images[0]"
            :src="campaign.images[0]"
            :alt="campaign.title"
            class="h-full w-full object-cover"
          />
          <div
            v-else
            class="flex h-full min-h-[16rem] items-center justify-center text-slate-400"
          >
            Sin imagen
          </div>
        </div>

        <div class="space-y-6 p-6 lg:p-8">
          <div class="flex flex-wrap items-center gap-2">
            <CampaignStatusBadge :status="campaign.status" />
            <span
              class="rounded-md px-2 py-1 text-xs"
              :class="countdown.isExpired ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'"
            >
              {{ countdown.isExpired ? 'Plazo cerrado' : `Cierra en ${countdown.label}` }}
            </span>
          </div>

          <div class="space-y-3">
            <h1 class="text-3xl font-bold text-slate-900">{{ campaign.title }}</h1>
            <p class="text-2xl font-bold text-indigo-600">
              {{ formatEur(campaign.unitPriceEur) }}
              <span class="text-sm font-medium text-slate-500">/ unidad</span>
            </p>
            <p class="text-slate-600">{{ campaign.description }}</p>
          </div>

          <CampaignProgress
            :current="campaign.currentUnits"
            :min="campaign.minUnits"
            :max="campaign.maxUnits"
          />

          <div class="rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
            <p v-if="campaign.shippingIncluded">Envío incluido en el precio.</p>
            <p v-if="campaign.customsDutyIncluded">Aduanas incluidas en el precio.</p>
            <a
              :href="campaign.productUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="mt-2 inline-block break-all font-medium text-indigo-600 hover:underline"
            >
              Ver producto original →
            </a>
          </div>

          <div
            v-if="
              campaign.sellerRating != null ||
              campaign.sellerRepurchasePct != null ||
              campaign.sellerComments
            "
            class="space-y-3 rounded-2xl border border-slate-200 p-4"
          >
            <h2 class="text-sm font-semibold text-slate-900">Vendedor</h2>
            <StarRatingInput
              v-if="campaign.sellerRating != null"
              :model-value="campaign.sellerRating"
              label="Valoración en plataforma"
              readonly
            />
            <p
              v-if="campaign.sellerRepurchasePct != null"
              class="text-sm text-slate-600"
            >
              Ratio de recompra:
              <strong class="text-slate-900">{{ campaign.sellerRepurchasePct }}%</strong>
            </p>
            <p v-if="campaign.sellerComments" class="text-sm text-slate-600">
              {{ campaign.sellerComments }}
            </p>
          </div>

          <div
            v-if="hasOjeadorData"
            class="space-y-3 rounded-2xl border border-slate-200 p-4"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h2 class="text-sm font-semibold text-slate-900">Ojeador</h2>
              <span
                v-if="campaign.ojeadorValidated"
                class="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
              >
                Producto validado
              </span>
            </div>
            <dl class="space-y-2 text-sm text-slate-600">
              <div v-if="campaign.ojeadorName" class="flex justify-between gap-4">
                <dt>Nombre</dt>
                <dd class="font-medium text-slate-900">{{ campaign.ojeadorName }}</dd>
              </div>
              <div v-if="campaign.ojeadorLocation" class="flex justify-between gap-4">
                <dt>Ubicación</dt>
                <dd class="font-medium text-slate-900">{{ campaign.ojeadorLocation }}</dd>
              </div>
            </dl>
            <StarRatingInput
              v-if="campaign.ojeadorRating != null"
              :model-value="campaign.ojeadorRating"
              label="Valoración del Ojeador"
              readonly
            />
            <p v-if="campaign.ojeadorComments" class="text-sm text-slate-600">
              {{ campaign.ojeadorComments }}
            </p>
          </div>

          <div
            v-if="hasSpainSalesContact"
            class="space-y-3 rounded-2xl border border-slate-200 p-4"
          >
            <h2 class="text-sm font-semibold text-slate-900">Responsable de ventas España</h2>
            <dl class="space-y-2 text-sm text-slate-600">
              <div v-if="campaign.spainSalesName" class="flex justify-between gap-4">
                <dt>Nombre</dt>
                <dd class="font-medium text-slate-900">{{ campaign.spainSalesName }}</dd>
              </div>
              <div v-if="campaign.spainSalesPhone" class="flex justify-between gap-4">
                <dt>Teléfono</dt>
                <dd>
                  <a
                    :href="`tel:${campaign.spainSalesPhone}`"
                    class="font-medium text-indigo-600 hover:underline"
                  >
                    {{ campaign.spainSalesPhone }}
                  </a>
                </dd>
              </div>
              <div v-if="campaign.spainSalesEmail" class="flex justify-between gap-4">
                <dt>Email</dt>
                <dd>
                  <a
                    :href="`mailto:${campaign.spainSalesEmail}`"
                    class="break-all font-medium text-indigo-600 hover:underline"
                  >
                    {{ campaign.spainSalesEmail }}
                  </a>
                </dd>
              </div>
              <div v-if="campaign.spainSalesWhatsapp" class="flex justify-between gap-4">
                <dt>WhatsApp</dt>
                <dd>
                  <a
                    :href="`https://wa.me/${campaign.spainSalesWhatsapp.replace(/\D/g, '')}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-medium text-indigo-600 hover:underline"
                  >
                    {{ campaign.spainSalesWhatsapp }}
                  </a>
                </dd>
              </div>
            </dl>
          </div>

          <button
            v-if="!canManageCampaign"
            type="button"
            class="w-full rounded-xl px-4 py-3 text-sm font-semibold transition"
            :class="
              canJoin
                ? 'bg-indigo-600 text-white hover:bg-indigo-700'
                : 'cursor-not-allowed bg-slate-200 text-slate-500'
            "
            :disabled="!canJoin"
            @click="openJoinModal"
          >
            {{ canJoin ? 'Unirse a la campaña' : 'Campaña no disponible' }}
          </button>

          <div v-else class="space-y-3">
            <RouterLink
              :to="`/campaigns/${campaign.id}/edit`"
              class="block w-full rounded-xl bg-amber-400 px-4 py-3 text-center text-sm font-bold text-slate-950 transition hover:bg-amber-300"
            >
              Editar campaña
            </RouterLink>

            <p class="rounded-xl bg-indigo-50 px-4 py-3 text-center text-sm font-medium text-indigo-700">
              {{
                authStore.isAdmin && !isOwner
                  ? 'Estás gestionando esta campaña como administrador'
                  : 'Eres el organizador de esta campaña'
              }}
            </p>
          </div>
        </div>
      </div>
    </article>

    <JoinCampaignModal
      v-if="campaign"
      v-model="joinModalOpen"
      :campaign="campaign"
      :addresses="addressStore.addresses"
      @success="handleJoinSuccess"
    />
  </section>
</template>
