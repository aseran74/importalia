<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ImportProductForm from '@/features/campaigns/components/ImportProductForm.vue'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import { campaignService } from '@/services/campaign.service'
import type { CreateCampaignDTO, UpdateCampaignDTO } from '@/types/campaign.types'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const campaignStore = useCampaignStore()

const campaignId = route.params.id as string
const submitting = ref(false)
const uploadErrors = ref<string[]>([])

const campaign = computed(() => campaignStore.currentCampaign)
const canEdit = computed(
  () => authStore.isAdmin || campaign.value?.organizerId === authStore.user?.id,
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

onMounted(async () => {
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
