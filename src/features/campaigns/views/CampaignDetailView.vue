<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import { useAddressStore } from '@/features/auth/store/useAddressStore'
import CampaignProgress from '@/features/campaigns/components/CampaignProgress.vue'
import CampaignStatusBadge from '@/features/campaigns/components/CampaignStatusBadge.vue'
import JoinCampaignModal from '@/features/orders/components/JoinCampaignModal.vue'
import CampaignDetailShell from '@/features/campaigns/components/CampaignDetailShell.vue'
import StarRatingInput from '@/shared/components/StarRatingInput.vue'
import { useCountdown } from '@/shared/composables/useCountdown'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'
import type { DeliveryPort } from '@/types/campaign.types'
import type { Order } from '@/types/order.types'

const deliveryPortLabels: Record<DeliveryPort, string> = {
  algeciras: 'Algeciras',
  valencia: 'Valencia',
  barcelona: 'Barcelona',
  bilbao: 'Bilbao',
  cartagena: 'Cartagena',
  las_palmas: 'Las Palmas',
}

function hasCostValue(value?: number): boolean {
  return value != null && value > 0
}

const route = useRoute()
const router = useRouter()
const campaignStore = useCampaignStore()
const authStore = useAuthStore()
const addressStore = useAddressStore()
const { formatEur } = useCurrencyFormat()

const campaignId = computed(() => route.params.id as string)
const joinModalOpen = ref(false)
const selectedImageIndex = ref(0)
const isFavorite = ref(false)
const isZoomed = ref(false)
const shareFeedback = ref(false)

const openSections = ref<Record<string, boolean>>({
  vendedor: false,
  ojeador: false,
  logistica: false,
  contacto: false,
})

function toggleSection(key: string): void {
  openSections.value[key] = !openSections.value[key]
}

const { countdown } = useCountdown(
  () => campaignStore.currentCampaign?.deadline ?? new Date(),
)

const campaign = computed(() => campaignStore.currentCampaign)
const campaignImages = computed(() => campaign.value?.images ?? [])
const selectedImage = computed(() => campaignImages.value[selectedImageIndex.value] ?? null)

const canJoin = computed(
  () => campaign.value?.status === 'open' && !countdown.value.isExpired,
)

const isOwner = computed(
  () => campaign.value?.organizerId === authStore.user?.id,
)

const canManageCampaign = computed(() => isOwner.value || authStore.isAdmin)

const progressTarget = computed(() => {
  const c = campaign.value
  if (!c) return 0
  return c.maxUnits ?? c.containerUnits ?? c.minUnits
})

const progressPct = computed(() => {
  const c = campaign.value
  if (!c || progressTarget.value <= 0) return 0
  return Math.min(100, Math.round((c.currentUnits / progressTarget.value) * 100))
})

const unitsRemaining = computed(() => {
  const c = campaign.value
  if (!c || progressTarget.value <= 0) return 0
  return Math.max(0, progressTarget.value - c.currentUnits)
})

function selectImage(index: number): void {
  if (index < 0 || index >= campaignImages.value.length) return
  selectedImageIndex.value = index
}

function nextImage(): void {
  const total = campaignImages.value.length
  if (total <= 1) return
  selectedImageIndex.value = (selectedImageIndex.value + 1) % total
}

function prevImage(): void {
  const total = campaignImages.value.length
  if (total <= 1) return
  selectedImageIndex.value = (selectedImageIndex.value - 1 + total) % total
}

function toggleFavorite(): void {
  isFavorite.value = !isFavorite.value
}

async function shareCampaign(): Promise<void> {
  const shareData = {
    title: campaign.value?.title ?? 'Campaña',
    url: window.location.href,
  }

  if (navigator.share) {
    try {
      await navigator.share(shareData)
    } catch {
      // El usuario cerró el diálogo de compartir.
    }
    return
  }

  await navigator.clipboard.writeText(shareData.url)
  shareFeedback.value = true
  window.setTimeout(() => {
    shareFeedback.value = false
  }, 2000)
}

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

const hasLogisticsBreakdown = computed(() => {
  const c = campaign.value
  if (!c) return false
  return Boolean(
    c.deliveryPort ||
      c.containerUnits ||
      hasCostValue(c.transportTotalEur) ||
      hasCostValue(c.costLogisticsEur) ||
      hasCostValue(c.customsTotalEur) ||
      hasCostValue(c.costArancelesEur) ||
      hasCostValue(c.costIvaEur) ||
      (c.certificationsRequired &&
        (hasCostValue(c.certificationsTotalEur) || hasCostValue(c.costCertificacionesEur))) ||
      c.estimatedDelivery ||
      c.shippingMethod,
  )
})

function formatDeliveryDate(date: Date): string {
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

async function openJoinModal(): Promise<void> {
  if (!authStore.isAuthenticated) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }

  await addressStore.fetchMine()
  joinModalOpen.value = true
}

function handleJoinSuccess(_order: Order): void {
  void campaignStore.fetchById(campaignId.value)
  void router.push('/my-orders')
}

watch(
  campaignId,
  async (id) => {
    if (!id) return

    selectedImageIndex.value = 0
    await campaignStore.fetchById(id)

    if (route.query.join === '1' && canJoin.value) {
      await openJoinModal()
    }
  },
  { immediate: true },
)
</script>

<template>
  <CampaignDetailShell>
  <section class="mx-auto max-w-7xl space-y-6 px-4 pb-16 pt-4 sm:px-6 lg:px-8">
    <div class="flex items-center justify-between">
      <RouterLink
        to="/campaigns"
        class="inline-flex items-center gap-1 text-sm font-medium text-slate-400 transition hover:text-white"
      >
        <span aria-hidden="true">←</span> Volver a campañas
      </RouterLink>

      <div class="flex items-center gap-2">
        <button
          type="button"
          class="relative inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm font-medium text-slate-300 shadow-sm transition hover:border-slate-500 hover:text-white"
          @click="shareCampaign"
        >
          <span aria-hidden="true">🔗</span> Compartir
          <span
            v-if="shareFeedback"
            class="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-xs text-white shadow-lg"
          >
            Enlace copiado
          </span>
        </button>
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm font-medium shadow-sm transition"
          :class="
            isFavorite
              ? 'border-rose-300/40 bg-rose-500/10 text-rose-300'
              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-white'
          "
          @click="toggleFavorite"
        >
          <span aria-hidden="true">{{ isFavorite ? '❤️' : '🤍' }}</span> Guardar
        </button>
      </div>
    </div>

    <div v-if="campaignStore.loading" class="space-y-6">
      <div class="animate-pulse space-y-4">
        <div class="aspect-[4/3] rounded-3xl bg-slate-800" />
        <div class="flex gap-2">
          <div v-for="i in 4" :key="i" class="h-20 w-24 rounded-xl bg-slate-800" />
        </div>
      </div>
      <div class="grid gap-6 lg:grid-cols-2">
        <div class="animate-pulse space-y-4">
          <div class="h-8 w-2/3 rounded-lg bg-slate-800" />
          <div class="h-10 w-1/2 rounded-lg bg-slate-800" />
          <div class="h-32 rounded-2xl bg-slate-800" />
          <div class="h-12 rounded-xl bg-slate-800" />
        </div>
        <div class="animate-pulse space-y-3">
          <div class="h-10 w-3/4 rounded-lg bg-slate-800" />
          <div class="h-48 rounded-2xl bg-slate-800" />
        </div>
      </div>
    </div>

    <div
      v-else-if="campaignStore.error"
      class="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
    >
      {{ campaignStore.error }}
    </div>

    <div
      v-else-if="!campaign"
      class="rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-12 text-center"
    >
      <p class="text-lg font-semibold text-white">Campaña no encontrada</p>
      <p class="mt-2 text-sm text-slate-400">
        Puede que se haya eliminado o el enlace no sea correcto.
      </p>
      <RouterLink
        to="/campaigns"
        class="mt-6 inline-flex rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
      >
        Ver todas las campañas
      </RouterLink>
    </div>

    <template v-else>
      <div class="space-y-6">
        <div class="space-y-4">
          <div
            class="group relative aspect-[4/3] overflow-hidden rounded-3xl bg-slate-900 shadow-sm lg:aspect-[21/9]"
          >
            <img
              v-if="selectedImage"
              :src="selectedImage"
              :alt="campaign.title"
              class="h-full w-full cursor-zoom-in object-cover transition duration-500"
              :class="isZoomed ? 'scale-150' : 'group-hover:scale-[1.03]'"
              @click="isZoomed = !isZoomed"
            />
            <div v-else class="flex h-full items-center justify-center text-slate-400">
              Sin imagen
            </div>

            <template v-if="campaignImages.length > 1">
              <button
                type="button"
                class="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/60 text-xl font-bold text-white opacity-0 shadow-lg backdrop-blur transition group-hover:opacity-100 hover:bg-slate-950/80"
                aria-label="Ver imagen anterior"
                @click.stop="prevImage"
              >
                ‹
              </button>
              <button
                type="button"
                class="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-slate-950/60 text-xl font-bold text-white opacity-0 shadow-lg backdrop-blur transition group-hover:opacity-100 hover:bg-slate-950/80"
                aria-label="Ver imagen siguiente"
                @click.stop="nextImage"
              >
                ›
              </button>
              <span
                class="absolute bottom-3 right-3 rounded-full bg-slate-950/65 px-3 py-1 text-xs font-semibold text-white backdrop-blur"
              >
                {{ selectedImageIndex + 1 }} / {{ campaignImages.length }}
              </span>
            </template>
          </div>

          <div
            v-if="campaignImages.length > 1"
            class="flex gap-2 overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/60 p-2"
          >
            <button
              v-for="(image, index) in campaignImages"
              :key="image"
              type="button"
              class="h-20 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition"
              :class="
                index === selectedImageIndex
                  ? 'border-amber-400 ring-2 ring-amber-200'
                  : 'border-transparent opacity-70 hover:opacity-100'
              "
              :aria-label="`Ver imagen ${index + 1}`"
              @click="selectImage(index)"
            >
              <img
                :src="image"
                :alt="`${campaign.title} ${index + 1}`"
                class="h-full w-full object-cover"
              />
            </button>
          </div>
        </div>

        <div class="grid gap-6 lg:grid-cols-2 lg:items-start">
        <aside class="lg:sticky lg:top-6 lg:self-start">
          <div
            class="space-y-5 rounded-3xl border border-slate-800 bg-slate-900/90 p-6 shadow-lg backdrop-blur"
          >
            <div class="flex flex-wrap items-center gap-2">
              <CampaignStatusBadge :status="campaign.status" />
              <span
                class="rounded-md px-2 py-1 text-xs font-medium"
                :class="
                  countdown.isExpired
                    ? 'bg-red-950 text-red-300'
                    : 'bg-slate-800 text-slate-300'
                "
              >
                {{ countdown.isExpired ? 'Plazo cerrado' : `Cierra en ${countdown.label}` }}
              </span>
            </div>

            <h1 class="text-2xl font-bold leading-tight text-white">
              {{ campaign.title }}
            </h1>

            <p class="text-3xl font-bold text-indigo-400">
              {{ formatEur(campaign.unitPriceEur) }}
              <span class="text-sm font-medium text-slate-400">/ unidad</span>
            </p>

            <div class="space-y-2">
              <CampaignProgress
                :current="campaign.currentUnits"
                :min="campaign.minUnits"
                :max="campaign.maxUnits"
                :container-units="campaign.containerUnits"
              />
              <div class="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  class="h-full rounded-full bg-gradient-to-r from-indigo-500 to-amber-400 transition-all duration-700"
                  :style="{ width: `${progressPct}%` }"
                />
              </div>
              <div class="flex items-center justify-between text-sm text-slate-400">
                <span>👥 {{ campaign.currentUnits }} compradores</span>
                <span>{{ progressPct }}%</span>
              </div>
              <p v-if="unitsRemaining > 0" class="text-xs text-slate-400">
                Quedan {{ unitsRemaining }} plazas para completar el contenedor
              </p>
            </div>

            <button
              v-if="!canManageCampaign"
              type="button"
              class="w-full rounded-xl px-4 py-3.5 text-base font-semibold shadow-sm transition"
              :class="
                canJoin
                  ? 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.99]'
                  : 'cursor-not-allowed bg-slate-800 text-slate-500'
              "
              :disabled="!canJoin"
              @click="openJoinModal"
            >
              {{ canJoin ? '🚀 Unirme ahora' : 'Campaña no disponible' }}
            </button>

            <RouterLink
              v-else
              :to="`/campaigns/${campaign.id}/edit`"
              class="block w-full rounded-xl bg-indigo-600 px-4 py-3.5 text-center text-base font-semibold text-white shadow-sm transition hover:bg-indigo-700 active:scale-[0.99]"
            >
              Editar campaña
            </RouterLink>

            <p
              v-if="canManageCampaign"
              class="text-center text-xs text-slate-400"
            >
              {{
                authStore.isAdmin && !isOwner
                  ? 'Gestionas esta campaña como administrador'
                  : 'Eres el organizador de esta campaña'
              }}
            </p>

            <ul class="space-y-1.5 text-sm text-slate-400">
              <li v-if="campaign.shippingIncluded" class="flex items-center gap-2">
                <span aria-hidden="true">✔</span> Envío incluido
              </li>
              <li v-if="campaign.customsDutyIncluded" class="flex items-center gap-2">
                <span aria-hidden="true">✔</span> Aduanas incluidas
              </li>
              <li class="flex items-center gap-2">
                <span aria-hidden="true">✔</span> Pago seguro
              </li>
            </ul>

            <a
              :href="campaign.productUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="block break-all text-center text-sm font-medium text-indigo-400 hover:underline"
            >
              Ver producto original →
            </a>
          </div>
        </aside>

        <div
          class="flex flex-col overflow-hidden rounded-3xl border border-slate-800 bg-slate-900"
        >
          <div class="border-b border-slate-800 px-5 py-4">
            <h2 class="font-semibold text-white">📦 Información del producto</h2>
          </div>
          <div class="px-5 py-4 text-sm leading-relaxed text-slate-300">
            <p class="whitespace-pre-line">{{ campaign.description }}</p>
          </div>
        </div>
        </div>
      </div>

      <div
        class="divide-y divide-slate-800 overflow-hidden rounded-3xl border border-slate-800 bg-slate-900"
      >
        <div
          v-if="
            campaign.sellerRating != null ||
            campaign.sellerRepurchasePct != null ||
            campaign.sellerComments
          "
        >
              <button
                type="button"
                class="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-white"
                @click="toggleSection('vendedor')"
              >
                <span>👤 Vendedor</span>
                <span
                  class="text-slate-400 transition-transform"
                  :class="{ 'rotate-180': openSections.vendedor }"
                >
                  ▼
                </span>
              </button>
              <div v-show="openSections.vendedor" class="space-y-3 px-6 pb-5 text-sm text-slate-300">
                <StarRatingInput
                  v-if="campaign.sellerRating != null"
                  :model-value="campaign.sellerRating"
                  label="Valoración en plataforma"
                  readonly
                />
                <p v-if="campaign.sellerRepurchasePct != null">
                  Ratio de recompra:
                  <strong class="text-white">{{ campaign.sellerRepurchasePct }}%</strong>
                </p>
                <p v-if="campaign.sellerComments">{{ campaign.sellerComments }}</p>
              </div>
            </div>

            <div v-if="hasOjeadorData">
              <button
                type="button"
                class="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-white"
                @click="toggleSection('ojeador')"
              >
                <span class="flex items-center gap-2">
                  🛡 Ojeador
                  <span
                    v-if="campaign.ojeadorValidated"
                    class="rounded-full bg-emerald-950 px-2.5 py-0.5 text-xs font-semibold text-emerald-300"
                  >
                    Validado
                  </span>
                </span>
                <span
                  class="text-slate-400 transition-transform"
                  :class="{ 'rotate-180': openSections.ojeador }"
                >
                  ▼
                </span>
              </button>
              <div v-show="openSections.ojeador" class="space-y-3 px-6 pb-5 text-sm text-slate-300">
                <dl class="space-y-2">
                  <div v-if="campaign.ojeadorName" class="flex justify-between gap-4">
                    <dt>Nombre</dt>
                    <dd class="font-medium text-white">{{ campaign.ojeadorName }}</dd>
                  </div>
                  <div v-if="campaign.ojeadorLocation" class="flex justify-between gap-4">
                    <dt>Ubicación</dt>
                    <dd class="font-medium text-white">{{ campaign.ojeadorLocation }}</dd>
                  </div>
                </dl>
                <StarRatingInput
                  v-if="campaign.ojeadorRating != null"
                  :model-value="campaign.ojeadorRating"
                  label="Valoración del Ojeador"
                  readonly
                />
                <p v-if="campaign.ojeadorComments">{{ campaign.ojeadorComments }}</p>
              </div>
            </div>

            <div>
              <button
                type="button"
                class="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-white"
                @click="toggleSection('logistica')"
              >
                <span>🚚 Logística</span>
                <span
                  class="text-slate-400 transition-transform"
                  :class="{ 'rotate-180': openSections.logistica }"
                >
                  ▼
                </span>
              </button>
              <div v-show="openSections.logistica" class="space-y-4 px-6 pb-5 text-sm text-slate-300">
                <p class="leading-relaxed text-slate-400">
                  El precio por unidad incluye el reparto de transporte marítimo, gestión aduanera,
                  IVA de importación y, si aplica, certificaciones u homologaciones entre todos los
                  participantes de la campaña.
                </p>

                <dl
                  v-if="hasLogisticsBreakdown"
                  class="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-slate-950/50"
                >
                  <div
                    v-if="campaign.deliveryPort"
                    class="flex items-start justify-between gap-4 px-4 py-3"
                  >
                    <dt class="text-slate-400">Puerto de entrega</dt>
                    <dd class="text-right font-medium text-white">
                      {{ deliveryPortLabels[campaign.deliveryPort] }}
                    </dd>
                  </div>

                  <div
                    v-if="campaign.containerUnits"
                    class="flex items-start justify-between gap-4 px-4 py-3"
                  >
                    <dt class="text-slate-400">Unidades por contenedor</dt>
                    <dd class="text-right font-medium text-white">
                      {{ campaign.containerUnits.toLocaleString('es-ES') }} uds
                    </dd>
                  </div>

                  <div
                    v-if="hasCostValue(campaign.transportTotalEur) || hasCostValue(campaign.costLogisticsEur)"
                    class="px-4 py-3"
                  >
                    <div class="flex items-start justify-between gap-4">
                      <dt class="text-slate-400">Transporte marítimo</dt>
                      <dd class="space-y-0.5 text-right">
                        <div
                          v-if="hasCostValue(campaign.transportTotalEur)"
                          class="font-medium text-white"
                        >
                          {{ formatEur(campaign.transportTotalEur!) }} total
                        </div>
                        <div
                          v-if="hasCostValue(campaign.costLogisticsEur)"
                          class="text-xs text-slate-400"
                        >
                          {{ formatEur(campaign.costLogisticsEur!) }} / ud
                        </div>
                      </dd>
                    </div>
                    <p class="mt-1.5 text-xs text-slate-500">
                      Flete desde origen hasta el puerto español, repartido entre el grupo.
                    </p>
                  </div>

                  <div
                    v-if="hasCostValue(campaign.customsTotalEur) || hasCostValue(campaign.costArancelesEur)"
                    class="px-4 py-3"
                  >
                    <div class="flex items-start justify-between gap-4">
                      <dt class="text-slate-400">Aduanas y aranceles</dt>
                      <dd class="space-y-0.5 text-right">
                        <div
                          v-if="hasCostValue(campaign.customsTotalEur)"
                          class="font-medium text-white"
                        >
                          {{ formatEur(campaign.customsTotalEur!) }} total
                        </div>
                        <div
                          v-if="hasCostValue(campaign.costArancelesEur)"
                          class="text-xs text-slate-400"
                        >
                          {{ formatEur(campaign.costArancelesEur!) }} / ud
                        </div>
                      </dd>
                    </div>
                    <p class="mt-1.5 text-xs text-slate-500">
                      Gestión aduanera, despacho y aranceles estimados sobre el valor de compra.
                    </p>
                  </div>

                  <div
                    v-if="hasCostValue(campaign.costIvaEur)"
                    class="px-4 py-3"
                  >
                    <div class="flex items-start justify-between gap-4">
                      <dt class="text-slate-400">IVA de importación</dt>
                      <dd class="font-medium text-white">
                        {{ formatEur(campaign.costIvaEur!) }} / ud
                      </dd>
                    </div>
                    <p class="mt-1.5 text-xs text-slate-500">
                      Impuesto aplicable en la entrada del producto en España.
                    </p>
                  </div>

                  <div
                    v-if="
                      campaign.certificationsRequired &&
                      (hasCostValue(campaign.certificationsTotalEur) ||
                        hasCostValue(campaign.costCertificacionesEur))
                    "
                    class="px-4 py-3"
                  >
                    <div class="flex items-start justify-between gap-4">
                      <dt class="text-slate-400">Certificaciones y homologaciones</dt>
                      <dd class="space-y-0.5 text-right">
                        <div
                          v-if="hasCostValue(campaign.certificationsTotalEur)"
                          class="font-medium text-white"
                        >
                          {{ formatEur(campaign.certificationsTotalEur!) }} total
                        </div>
                        <div
                          v-if="hasCostValue(campaign.costCertificacionesEur)"
                          class="text-xs text-slate-400"
                        >
                          {{ formatEur(campaign.costCertificacionesEur!) }} / ud
                        </div>
                      </dd>
                    </div>
                    <p class="mt-1.5 text-xs text-slate-500">
                      Documentación técnica, ensayos o homologaciones necesarias para comercializar
                      el producto en la UE.
                    </p>
                  </div>

                  <div
                    v-else-if="campaign.certificationsRequired"
                    class="px-4 py-3"
                  >
                    <dt class="text-slate-400">Certificaciones y homologaciones</dt>
                    <dd class="mt-1 text-white">Requeridas para este producto</dd>
                    <p class="mt-1.5 text-xs text-slate-500">
                      El organizador ha indicado que hacen falta certificaciones o homologaciones.
                    </p>
                  </div>

                  <div
                    v-if="campaign.estimatedDelivery"
                    class="flex items-start justify-between gap-4 px-4 py-3"
                  >
                    <dt class="text-slate-400">Entrega estimada en España</dt>
                    <dd class="text-right font-medium text-white">
                      {{ formatDeliveryDate(campaign.estimatedDelivery) }}
                    </dd>
                  </div>

                  <div
                    v-if="campaign.shippingMethod"
                    class="flex items-start justify-between gap-4 px-4 py-3"
                  >
                    <dt class="text-slate-400">Método de envío</dt>
                    <dd class="text-right font-medium text-white">
                      {{ campaign.shippingMethod }}
                    </dd>
                  </div>
                </dl>

                <ul class="space-y-1.5 text-sm">
                  <li v-if="campaign.shippingIncluded" class="flex items-center gap-2 text-emerald-300">
                    <span aria-hidden="true">✔</span> Envío incluido en el precio final
                  </li>
                  <li v-if="campaign.customsDutyIncluded" class="flex items-center gap-2 text-emerald-300">
                    <span aria-hidden="true">✔</span> Aduanas incluidas en el precio final
                  </li>
                </ul>

                <p
                  v-if="!hasLogisticsBreakdown && !campaign.shippingIncluded && !campaign.customsDutyIncluded"
                  class="text-slate-400"
                >
                  Consulta el reparto de gastos logísticos en la descripción de la campaña.
                </p>
              </div>
            </div>

            <div v-if="hasSpainSalesContact">
              <button
                type="button"
                class="flex w-full items-center justify-between px-6 py-4 text-left font-semibold text-white"
                @click="toggleSection('contacto')"
              >
                <span>📞 Responsable España</span>
                <span
                  class="text-slate-400 transition-transform"
                  :class="{ 'rotate-180': openSections.contacto }"
                >
                  ▼
                </span>
              </button>
              <div v-show="openSections.contacto" class="px-6 pb-5">
                <dl class="space-y-2 text-sm text-slate-300">
                  <div v-if="campaign.spainSalesName" class="flex justify-between gap-4">
                    <dt>Nombre</dt>
                    <dd class="font-medium text-white">{{ campaign.spainSalesName }}</dd>
                  </div>
                  <div v-if="campaign.spainSalesPhone" class="flex justify-between gap-4">
                    <dt>Teléfono</dt>
                    <dd>
                      <a
                        :href="`tel:${campaign.spainSalesPhone}`"
                        class="font-medium text-indigo-400 hover:underline"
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
                        class="break-all font-medium text-indigo-400 hover:underline"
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
                        class="font-medium text-indigo-400 hover:underline"
                      >
                        {{ campaign.spainSalesWhatsapp }}
                      </a>
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
      </div>
    </template>

    <JoinCampaignModal
      v-if="campaign"
      v-model="joinModalOpen"
      :campaign="campaign"
      :addresses="addressStore.addresses"
      @success="handleJoinSuccess"
    />
  </section>
  </CampaignDetailShell>
</template>
