<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ImportProductForm from '@/features/campaigns/components/ImportProductForm.vue'
import CampaignStatusBadge from '@/features/campaigns/components/CampaignStatusBadge.vue'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import { campaignService } from '@/services/campaign.service'
import type { CampaignStatus, CreateCampaignDTO, UpdateCampaignDTO } from '@/types/campaign.types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const campaignStore = useCampaignStore()

const campaignId = route.params.id as string
const submitting = ref(false)
const uploadErrors = ref<string[]>([])
const adminSaving = ref(false)
const adminError = ref<string | null>(null)

const adminStatus = ref<CampaignStatus>('open')
const adminFinalized = ref(false)

const campaign = computed(() => campaignStore.currentCampaign)
const canEdit = computed(
  () => authStore.isAdmin || campaign.value?.organizerId === authStore.user?.id,
)

const statusOptions: { value: CampaignStatus; label: string }[] = [
  { value: 'draft', label: 'Borrador' },
  { value: 'open', label: 'Abierta' },
  { value: 'funded', label: 'Financiada' },
  { value: 'ordered', label: 'Pedida' },
  { value: 'shipped', label: 'En tránsito' },
  { value: 'in_customs', label: 'En aduana' },
  { value: 'distributing', label: 'Distribuyendo' },
  { value: 'delivered', label: 'Entregada' },
  { value: 'cancelled', label: 'Cancelada' },
  { value: 'disputed', label: 'Incidencia' },
]

watch(
  campaign,
  (value) => {
    if (!value) return
    adminStatus.value = value.status
    adminFinalized.value = value.adminFinalized
  },
  { immediate: true },
)

async function handleSubmit(
  dto: CreateCampaignDTO,
  images: File[],
  _mode: 'draft' | 'publish',
  existingImageUrls: string[],
): Promise<void> {
  if (!canEdit.value) {
    return
  }

  submitting.value = true
  uploadErrors.value = []

  try {
    const payload: UpdateCampaignDTO = {
      ...dto,
      images: existingImageUrls,
      status: _mode === 'draft' ? 'draft' : (campaign.value?.status ?? dto.status),
    }

    await campaignStore.update(campaignId, payload)

    for (const image of images) {
      try {
        await campaignService.uploadImage(campaignId, image)
      } catch {
        uploadErrors.value.push(image.name)
      }
    }

    await router.push(`/campaigns/${campaignId}`)
  } finally {
    submitting.value = false
  }
}

async function saveAdminState(reopen = false): Promise<void> {
  if (!authStore.isAdmin || !campaign.value) {
    return
  }

  adminSaving.value = true
  adminError.value = null

  try {
    await campaignStore.update(campaignId, {
      status: reopen ? 'open' : adminStatus.value,
      adminFinalized: reopen ? false : adminFinalized.value,
    })
    await campaignStore.fetchById(campaignId)
  } catch (error) {
    adminError.value = error instanceof Error ? error.message : 'No se pudo guardar el estado admin'
  } finally {
    adminSaving.value = false
  }
}

onMounted(async () => {
  if (!authStore.initialized) {
    await authStore.initialize()
  }

  await campaignStore.fetchById(campaignId)

  if (!canEdit.value) {
    await router.replace(`/campaigns/${campaignId}`)
  }
})
</script>

<template>
  <section class="space-y-6">
    <button
      type="button"
      class="text-sm font-medium text-slate-400 transition hover:text-white"
      @click="router.back()"
    >
      ← Volver
    </button>

    <div class="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
      <p class="text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">
        Administración de campañas
      </p>
      <h1 class="mt-2 text-3xl font-bold text-white">Editar campaña</h1>
      <p class="mt-2 max-w-2xl text-slate-300">
        Actualiza los datos del producto, costes, vendedor y publicación.
      </p>
    </div>

    <div
      v-if="authStore.isAdmin && campaign"
      class="rounded-2xl border border-amber-300/20 bg-amber-400/5 p-5"
    >
      <div class="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p class="text-sm font-semibold uppercase tracking-[0.18em] text-amber-300">
            Control admin
          </p>
          <p class="mt-1 text-sm text-slate-300">
            Cambia el estado operativo o archiva la campaña en finalizadas.
          </p>
        </div>
        <CampaignStatusBadge :status="campaign.status" />
      </div>

      <div class="mt-4 grid gap-4 md:grid-cols-2">
        <label class="block space-y-1.5">
          <span class="text-sm font-medium text-slate-200">Estado de la campaña</span>
          <select
            v-model="adminStatus"
            class="w-full rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300/20"
          >
            <option v-for="option in statusOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
        </label>

        <label class="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-950/50 px-4 py-3 text-sm text-slate-200">
          <input
            v-model="adminFinalized"
            type="checkbox"
            class="h-4 w-4 rounded border-slate-500 text-amber-400 focus:ring-amber-300"
          />
          <span>
            <span class="font-medium text-white">Marcar como finalizada</span>
            <span class="mt-0.5 block text-xs text-slate-400">
              Se oculta del listado público y pasa a la pestaña Finalizadas.
            </span>
          </span>
        </label>
      </div>

      <div class="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          class="rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300 disabled:opacity-60"
          :disabled="adminSaving"
          @click="saveAdminState(false)"
        >
          {{ adminSaving ? 'Guardando…' : 'Guardar estado admin' }}
        </button>
        <button
          type="button"
          class="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-60"
          :disabled="adminSaving"
          @click="saveAdminState(true)"
        >
          Reabrir campaña
        </button>
      </div>

      <p v-if="adminError" class="mt-3 text-sm text-red-300">{{ adminError }}</p>
    </div>

    <div v-if="campaignStore.loading && !campaign" class="h-96 animate-pulse rounded-3xl bg-white/10" />

    <div
      v-else-if="campaignStore.error"
      class="rounded-2xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
    >
      {{ campaignStore.error }}
    </div>

    <ImportProductForm
      v-else-if="campaign && canEdit"
      :initial-campaign="campaign"
      :loading="submitting || campaignStore.loading"
      :error="campaignStore.error"
      :require-images="false"
      draft-label="Guardar como borrador"
      submit-label="Guardar cambios"
      @submit="handleSubmit"
    />

    <p
      v-if="uploadErrors.length > 0"
      class="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      La campaña se actualizó, pero no se pudieron subir:
      {{ uploadErrors.join(', ') }}.
    </p>
  </section>
</template>
