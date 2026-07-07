<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCampaignStore } from '@/features/campaigns/store/useCampaignStore'
import { campaignService } from '@/services/campaign.service'
import ImportProductForm from '@/features/campaigns/components/ImportProductForm.vue'
import type { CreateCampaignDTO } from '@/types/campaign.types'

const router = useRouter()
const campaignStore = useCampaignStore()
const submitting = ref(false)
const uploadErrors = ref<string[]>([])

async function handleSubmit(
  dto: CreateCampaignDTO,
  images: File[],
  mode: 'draft' | 'publish',
): Promise<void> {
  submitting.value = true
  uploadErrors.value = []

  try {
    const campaign = await campaignStore.create(dto)

    for (const image of images) {
      try {
        await campaignService.uploadImage(campaign.id, image)
      } catch {
        uploadErrors.value.push(image.name)
      }
    }

    if (mode === 'draft') {
      await router.push('/my-campaigns')
      return
    }

    await router.push(`/campaigns/${campaign.id}`)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="space-y-6">
    <div class="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 to-white p-6">
      <p class="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
        Importar desde China
      </p>
      <h1 class="mt-2 text-3xl font-bold text-slate-900">Subir producto</h1>
      <p class="mt-2 max-w-2xl text-slate-600">
        Crea una campaña de compra conjunta: defines el producto, el precio por unidad y el mínimo
        de participantes. Cuando se alcance, coordináis el pedido al proveedor chino.
      </p>
    </div>

    <ImportProductForm
      :loading="submitting || campaignStore.loading"
      :error="campaignStore.error"
      @submit="handleSubmit"
    />

    <p
      v-if="uploadErrors.length > 0"
      class="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800"
    >
      La campaña se creó, pero no se pudieron subir:
      {{ uploadErrors.join(', ') }}.
    </p>
  </section>
</template>
