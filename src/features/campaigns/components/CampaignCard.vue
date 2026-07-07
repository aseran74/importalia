<script setup lang="ts">
import { computed } from 'vue'
import type { Campaign } from '../../../types/campaign.types'
import { useCountdown } from '../../../shared/composables/useCountdown'
import { useCurrencyFormat } from '../../../shared/composables/useCurrencyFormat'
import CampaignStatusBadge from './CampaignStatusBadge.vue'

const props = defineProps<{
  campaign: Campaign
}>()

const emit = defineEmits<{
  join: [campaign: Campaign]
  click: [campaign: Campaign]
}>()

const { formatEur } = useCurrencyFormat()
const { countdown } = useCountdown(() => props.campaign.deadline)

const coverImage = computed(() => props.campaign.images[0] ?? null)
const canJoin = computed(() => props.campaign.status === 'open' && !countdown.value.isExpired)
const formattedPrice = computed(() => formatEur(props.campaign.unitPriceEur))
const remainingUnits = computed(() =>
  Math.max(0, props.campaign.minUnits - props.campaign.currentUnits),
)
const progressPercent = computed(() => {
  if (props.campaign.minUnits <= 0) return 0
  return Math.min(100, Math.round((props.campaign.currentUnits / props.campaign.minUnits) * 100))
})
const sellerRatingLabel = computed(() =>
  props.campaign.sellerRating != null ? `${props.campaign.sellerRating}/5` : null,
)
const hasTrustSignals = computed(
  () =>
    props.campaign.ojeadorValidated ||
    props.campaign.sellerRating != null ||
    props.campaign.sellerRepurchasePct != null,
)

const categoryLabels: Record<Campaign['category'], string> = {
  electronics: 'Electrónica',
  clothing: 'Ropa',
  home: 'Hogar',
  beauty: 'Belleza',
  toys: 'Juguetes',
  sports: 'Deportes',
  automotive: 'Motor',
  tools: 'Herramientas',
  food: 'Alimentación',
  other: 'Otros',
}

const categoryLabel = computed(() => categoryLabels[props.campaign.category])

function handleCardClick(): void {
  emit('click', props.campaign)
}

function handleJoin(event: Event): void {
  event.stopPropagation()
  emit('join', props.campaign)
}
</script>

<template>
  <article
    class="group relative flex w-full flex-col overflow-hidden rounded-[1.75rem] border border-white/10 bg-slate-900 shadow-2xl shadow-black/20 transition duration-300 hover:-translate-y-1 hover:border-amber-300/70 hover:shadow-amber-500/10 active:scale-[0.99]"
    role="button"
    tabindex="0"
    @click="handleCardClick"
    @keydown.enter="handleCardClick"
  >
    <div class="relative aspect-[4/3] w-full overflow-hidden bg-slate-800">
      <img
        v-if="coverImage"
        :src="coverImage"
        :alt="campaign.title"
        class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        loading="lazy"
      />
      <div
        v-else
        class="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-800 to-slate-900 text-sm font-medium text-slate-500"
      >
        Sin imagen
      </div>

      <div class="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/10 to-transparent" />

      <div class="absolute left-3 top-3 flex flex-wrap gap-2">
        <CampaignStatusBadge :status="campaign.status" />
        <span
          v-if="campaign.featured"
          class="rounded-full bg-amber-400 px-2.5 py-1 text-xs font-semibold text-amber-950"
        >
          Destacada
        </span>
      </div>

      <div class="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
        <div class="min-w-0">
          <p class="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/70">
            {{ categoryLabel }}
          </p>
          <p class="mt-1 line-clamp-2 text-lg font-extrabold leading-tight text-white">
            {{ campaign.title }}
          </p>
        </div>
        <div class="shrink-0 rounded-2xl bg-amber-400 px-3 py-2 text-right shadow-lg shadow-amber-950/20">
          <p class="text-[10px] font-bold uppercase tracking-wide text-amber-950/70">Unidad</p>
          <p class="text-base font-black text-slate-950">{{ formattedPrice }}</p>
        </div>
      </div>
    </div>

    <div class="flex flex-1 flex-col gap-4 p-4">
      <div class="space-y-3">
        <p class="line-clamp-2 text-sm text-slate-300">
          {{ campaign.description }}
        </p>

        <div class="flex flex-wrap items-center gap-2 text-xs font-medium">
          <span
            class="rounded-full px-2.5 py-1"
            :class="countdown.isExpired ? 'bg-red-500/15 text-red-200' : 'bg-white/10 text-slate-300'"
          >
            {{ countdown.isExpired ? 'Plazo cerrado' : `Cierra en ${countdown.label}` }}
          </span>
          <span
            v-if="campaign.shippingIncluded"
            class="rounded-full bg-sky-400/10 px-2.5 py-1 text-sky-200"
          >
            Envío incluido
          </span>
          <span
            v-if="campaign.customsDutyIncluded"
            class="rounded-full bg-emerald-400/10 px-2.5 py-1 text-emerald-200"
          >
            Aduanas incluidas
          </span>
        </div>
      </div>

      <div
        v-if="hasTrustSignals"
        class="grid gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-3 text-xs sm:grid-cols-3"
      >
        <div v-if="campaign.ojeadorValidated" class="rounded-xl bg-slate-950/70 px-3 py-2">
          <p class="font-bold text-emerald-300">Ojeador</p>
          <p class="mt-0.5 text-slate-400">Validado</p>
        </div>
        <div v-if="sellerRatingLabel" class="rounded-xl bg-slate-950/70 px-3 py-2">
          <p class="font-bold text-amber-300">Rating</p>
          <p class="mt-0.5 text-slate-400">{{ sellerRatingLabel }}</p>
        </div>
        <div v-if="campaign.sellerRepurchasePct != null" class="rounded-xl bg-slate-950/70 px-3 py-2">
          <p class="font-bold text-white">Recompra</p>
          <p class="mt-0.5 text-slate-400">{{ campaign.sellerRepurchasePct }}%</p>
        </div>
      </div>

      <div class="rounded-2xl border border-white/10 bg-slate-950/45 p-3">
        <div class="mb-2 flex items-center justify-between text-xs">
          <span class="font-bold uppercase tracking-wide text-slate-500">Grupo</span>
          <span class="font-semibold text-slate-200">
            {{ campaign.currentUnits }} / {{ campaign.minUnits }} uds
          </span>
        </div>
        <div class="h-2.5 overflow-hidden rounded-full bg-white/10">
          <div
            class="h-full rounded-full bg-gradient-to-r from-amber-400 to-emerald-400 transition-all duration-500"
            :style="{ width: `${progressPercent}%` }"
          />
        </div>
        <p class="mt-2 text-xs text-slate-400">
          {{
            remainingUnits === 0
              ? 'Mínimo alcanzado'
              : `Faltan ${remainingUnits} unidades para activar el pedido`
          }}
        </p>
      </div>

      <div class="mt-auto flex items-center justify-between gap-3 pt-1">
        <div class="min-w-0 text-xs text-slate-400">
          <p v-if="campaign.organizer?.name" class="truncate">
            Organiza {{ campaign.organizer.name }}
          </p>
          <p class="truncate">Compra conjunta desde China</p>
        </div>

        <button
          type="button"
          class="shrink-0 rounded-xl px-4 py-2.5 text-sm font-bold transition"
          :class="
            canJoin
              ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
              : 'cursor-not-allowed bg-white/10 text-slate-500'
          "
          :disabled="!canJoin"
          @click="handleJoin"
        >
          Unirse
        </button>
      </div>
    </div>
  </article>
</template>
