<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import AppButton from '@/shared/components/AppButton.vue'
import AppInput from '@/shared/components/AppInput.vue'
import type { CampaignCategory, CreateCampaignDTO } from '@/types/campaign.types'

const emit = defineEmits<{
  submit: [dto: CreateCampaignDTO, images: File[]]
}>()

defineProps<{
  loading?: boolean
  error?: string | null
}>()

const categories: { value: CampaignCategory; label: string }[] = [
  { value: 'electronics', label: 'Electrónica' },
  { value: 'clothing', label: 'Ropa' },
  { value: 'home', label: 'Hogar' },
  { value: 'beauty', label: 'Belleza' },
  { value: 'toys', label: 'Juguetes' },
  { value: 'sports', label: 'Deportes' },
  { value: 'automotive', label: 'Motor' },
  { value: 'tools', label: 'Herramientas' },
  { value: 'food', label: 'Alimentación' },
  { value: 'other', label: 'Otros' },
]

const form = reactive({
  title: '',
  description: '',
  productUrl: '',
  category: 'electronics' as CampaignCategory,
  unitPriceEur: '' as string | number,
  minUnits: '' as string | number,
  maxUnits: '' as string | number,
  deadline: '',
  shippingIncluded: false,
  customsDutyIncluded: false,
  tags: '',
})

const images = ref<File[]>([])
const imagePreviews = ref<string[]>([])
const formError = ref<string | null>(null)

const minDeadline = computed(() => {
  const now = new Date()
  now.setDate(now.getDate() + 1)
  return now.toISOString().slice(0, 16)
})

function onImagesChange(event: Event): void {
  const files = Array.from((event.target as HTMLInputElement).files ?? [])
  images.value = files.slice(0, 5)
  imagePreviews.value = images.value.map((file) => URL.createObjectURL(file))
}

function validate(): string | null {
  if (form.title.trim().length < 3) return 'El título debe tener al menos 3 caracteres'
  if (!form.productUrl.trim().startsWith('http')) return 'Introduce una URL de producto válida'
  if (Number(form.unitPriceEur) <= 0) return 'El precio por unidad debe ser mayor que 0'
  if (Number(form.minUnits) <= 0) return 'El mínimo de unidades debe ser mayor que 0'
  if (form.maxUnits !== '' && Number(form.maxUnits) < Number(form.minUnits)) {
    return 'El máximo no puede ser menor que el mínimo'
  }
  if (!form.deadline) return 'Indica una fecha límite'
  if (new Date(form.deadline).getTime() <= Date.now()) return 'La fecha límite debe ser futura'
  return null
}

function handleSubmit(): void {
  formError.value = validate()
  if (formError.value) {
    return
  }

  const dto: CreateCampaignDTO = {
    title: form.title.trim(),
    description: form.description.trim(),
    productUrl: form.productUrl.trim(),
    category: form.category,
    unitPriceEur: Number(form.unitPriceEur),
    minUnits: Number(form.minUnits),
    maxUnits: form.maxUnits !== '' ? Number(form.maxUnits) : undefined,
    deadline: new Date(form.deadline).toISOString(),
    shippingIncluded: form.shippingIncluded,
    customsDutyIncluded: form.customsDutyIncluded,
    tags: form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
  }

  emit('submit', dto, images.value)
}
</script>

<template>
  <form class="space-y-6" @submit.prevent="handleSubmit">
    <div class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Información del producto
      </h2>

      <AppInput v-model="form.title" label="Título" placeholder="Ej. Auriculares Bluetooth TWS" required />

      <label class="block space-y-1.5">
        <span class="text-sm font-medium text-slate-700">Descripción</span>
        <textarea
          v-model="form.description"
          rows="4"
          placeholder="Describe el producto, características, condiciones..."
          class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </label>

      <AppInput
        v-model="form.productUrl"
        label="URL del producto"
        type="url"
        placeholder="https://es.aliexpress.com/item/..."
        required
      />

      <label class="block space-y-1.5">
        <span class="text-sm font-medium text-slate-700">Categoría</span>
        <select
          v-model="form.category"
          class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        >
          <option v-for="cat in categories" :key="cat.value" :value="cat.value">
            {{ cat.label }}
          </option>
        </select>
      </label>

      <label class="block space-y-1.5">
        <span class="text-sm font-medium text-slate-700">Imágenes (máx. 5)</span>
        <input
          type="file"
          accept="image/*"
          multiple
          class="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-indigo-700 hover:file:bg-indigo-100"
          @change="onImagesChange"
        />
      </label>

      <div v-if="imagePreviews.length > 0" class="flex flex-wrap gap-2">
        <img
          v-for="(preview, index) in imagePreviews"
          :key="index"
          :src="preview"
          alt=""
          class="h-16 w-16 rounded-lg object-cover"
        />
      </div>
    </div>

    <div class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <h2 class="text-sm font-semibold uppercase tracking-wide text-slate-500">
        Precios y unidades
      </h2>

      <div class="grid gap-4 sm:grid-cols-3">
        <AppInput v-model="form.unitPriceEur" label="Precio/unidad (€)" type="number" placeholder="0.00" required />
        <AppInput v-model="form.minUnits" label="Mínimo unidades" type="number" placeholder="10" required />
        <AppInput v-model="form.maxUnits" label="Máximo (opcional)" type="number" placeholder="100" />
      </div>

      <label class="block space-y-1.5">
        <span class="text-sm font-medium text-slate-700">Fecha límite</span>
        <input
          v-model="form.deadline"
          type="datetime-local"
          :min="minDeadline"
          class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </label>

      <div class="flex flex-col gap-2 sm:flex-row sm:gap-6">
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input v-model="form.shippingIncluded" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600" />
          Envío incluido en el precio
        </label>
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input v-model="form.customsDutyIncluded" type="checkbox" class="h-4 w-4 rounded border-slate-300 text-indigo-600" />
          Aduanas incluidas
        </label>
      </div>

      <AppInput v-model="form.tags" label="Etiquetas (separadas por comas)" placeholder="oferta, novedad" />
    </div>

    <p v-if="formError || error" class="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
      {{ formError || error }}
    </p>

    <AppButton type="submit" :loading="loading" class="w-full sm:w-auto">
      Publicar campaña
    </AppButton>
  </form>
</template>
