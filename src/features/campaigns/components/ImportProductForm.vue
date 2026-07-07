<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppButton from '@/shared/components/AppButton.vue'
import AppInput from '@/shared/components/AppInput.vue'
import StarRatingInput from '@/shared/components/StarRatingInput.vue'
import ProductImageUpload from '@/features/campaigns/components/ProductImageUpload.vue'
import ImportShippingCalculator from '@/features/campaigns/components/ImportShippingCalculator.vue'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'
import type { CampaignCategory, CreateCampaignDTO } from '@/types/campaign.types'
import type { SupplierPlatform } from '@/types/supplier.types'

const emit = defineEmits<{
  submit: [dto: CreateCampaignDTO, images: File[], mode: 'draft' | 'publish']
}>()

defineProps<{
  loading?: boolean
  error?: string | null
}>()

const { formatEur } = useCurrencyFormat()

const steps = ['Producto', 'Importación', 'Publicación'] as const
const currentStep = ref(0)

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

const platformLabels: Record<SupplierPlatform, string> = {
  aliexpress: 'AliExpress',
  '1688': '1688.com',
  alibaba: 'Alibaba',
  temu: 'Temu',
  direct: 'Proveedor directo',
}

const form = reactive({
  title: '',
  description: '',
  productUrl: '',
  category: 'electronics' as CampaignCategory,
  unitPriceEur: '' as string | number,
  unitPriceCny: '' as string | number,
  productCostEur: '' as string | number,
  costIvaEur: '' as string | number,
  costArancelesEur: '' as string | number,
  costCertificacionesEur: '' as string | number,
  minUnits: '' as string | number,
  maxUnits: '' as string | number,
  deadline: '',
  estimatedDelivery: '',
  shippingIncluded: false,
  customsDutyIncluded: false,
  sellerRating: null as number | null,
  sellerComments: '',
  sellerRepurchasePct: '' as string | number,
  ojeadorValidated: false,
  spainSalesName: '',
  spainSalesPhone: '',
  spainSalesEmail: '',
  spainSalesWhatsapp: '',
  tags: '',
})

const hasSpainSalesContact = computed(() =>
  Boolean(
    form.spainSalesName.trim() ||
      form.spainSalesPhone.trim() ||
      form.spainSalesEmail.trim() ||
      form.spainSalesWhatsapp.trim(),
  ),
)

const images = ref<File[]>([])
const formError = ref<string | null>(null)
const logisticsCostPerUnit = ref<number | null>(null)
const logisticsScenario = ref<string | null>(null)

function parseAmount(value: string | number): number {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

function handleLogisticsCost(cost: number, scenario: 'medio_contenedor' | 'contenedor_entero'): void {
  logisticsCostPerUnit.value = cost
  logisticsScenario.value =
    scenario === 'medio_contenedor' ? 'medio contenedor' : 'contenedor entero'
}

const importCostBreakdown = computed(() => ({
  product: parseAmount(form.productCostEur),
  logistics: logisticsCostPerUnit.value ?? 0,
  iva: parseAmount(form.costIvaEur),
  aranceles: parseAmount(form.costArancelesEur),
  certificaciones: parseAmount(form.costCertificacionesEur),
}))

const suggestedUnitPrice = computed(() => {
  const { product, logistics, iva, aranceles, certificaciones } = importCostBreakdown.value
  const total = product + logistics + iva + aranceles + certificaciones
  return total > 0 ? total : null
})

const hasImportCostBreakdown = computed(() => {
  const { product, logistics, iva, aranceles, certificaciones } = importCostBreakdown.value
  return product > 0 || logistics > 0 || iva > 0 || aranceles > 0 || certificaciones > 0
})

function applySuggestedUnitPrice(): void {
  if (suggestedUnitPrice.value != null) {
    form.unitPriceEur = Math.round(suggestedUnitPrice.value * 100) / 100
  }
}

const detectedPlatform = computed<SupplierPlatform | null>(() => {
  const url = form.productUrl.toLowerCase()
  if (url.includes('aliexpress')) return 'aliexpress'
  if (url.includes('1688.com') || url.includes('1688.')) return '1688'
  if (url.includes('alibaba')) return 'alibaba'
  if (url.includes('temu')) return 'temu'
  return null
})

const minDeadline = computed(() => {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 16)
})

const estimatedTotalAtMin = computed(() => {
  const price = Number(form.unitPriceEur)
  const min = Number(form.minUnits)
  if (!price || !min) return null
  return price * min
})

function defaultDeadline(): string {
  const date = new Date()
  date.setDate(date.getDate() + 14)
  return date.toISOString().slice(0, 16)
}

if (!form.deadline) {
  form.deadline = defaultDeadline()
}

watch(
  () => form.productUrl,
  (url) => {
    if (!form.title && url.length > 10) {
      try {
        const parsed = new URL(url)
        const slug = parsed.pathname.split('/').filter(Boolean).pop() ?? ''
        if (slug && slug.length > 3) {
          form.title = slug.replace(/[-_]/g, ' ').slice(0, 80)
        }
      } catch {
        // URL incompleta mientras escribe
      }
    }
  },
)

function validateStep(step: number): string | null {
  if (step === 0) {
    if (form.title.trim().length < 3) return 'El nombre del producto debe tener al menos 3 caracteres'
    if (!form.productUrl.trim().startsWith('http')) return 'Pega la URL del producto en China'
    if (images.value.length === 0) return 'Sube al menos una foto del producto'
    if (form.sellerRepurchasePct !== '') {
      const pct = Number(form.sellerRepurchasePct)
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        return 'El ratio de recompra debe ser un porcentaje entre 0 y 100'
      }
    }
    const email = form.spainSalesEmail.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'El email del responsable de ventas no es válido'
    }
    return null
  }

  if (step === 1) {
    if (Number(form.unitPriceEur) <= 0) return 'Indica el precio por unidad en euros'
    if (Number(form.minUnits) <= 0) return 'Indica el mínimo de unidades para activar el pedido'
    if (form.maxUnits !== '' && Number(form.maxUnits) < Number(form.minUnits)) {
      return 'El máximo no puede ser menor que el mínimo'
    }
    return null
  }

  if (!form.deadline) return 'Indica la fecha límite para unirse'
  if (new Date(form.deadline).getTime() <= Date.now()) {
    return 'La fecha límite debe ser futura'
  }

  return null
}

function nextStep(): void {
  formError.value = validateStep(currentStep.value)
  if (formError.value) return
  currentStep.value = Math.min(currentStep.value + 1, steps.length - 1)
}

function prevStep(): void {
  formError.value = null
  currentStep.value = Math.max(currentStep.value - 1, 0)
}

function buildDto(status: 'draft' | 'open'): CreateCampaignDTO {
  return {
    title: form.title.trim(),
    description: form.description.trim(),
    productUrl: form.productUrl.trim(),
    category: form.category,
    unitPriceEur: Number(form.unitPriceEur),
    unitPriceCny: form.unitPriceCny !== '' ? Number(form.unitPriceCny) : undefined,
    costLogisticsEur: logisticsCostPerUnit.value ?? undefined,
    costIvaEur: parseAmount(form.costIvaEur) || undefined,
    costArancelesEur: parseAmount(form.costArancelesEur) || undefined,
    costCertificacionesEur: parseAmount(form.costCertificacionesEur) || undefined,
    minUnits: Number(form.minUnits),
    maxUnits: form.maxUnits !== '' ? Number(form.maxUnits) : undefined,
    deadline: new Date(form.deadline).toISOString(),
    estimatedDelivery: form.estimatedDelivery
      ? new Date(form.estimatedDelivery).toISOString()
      : undefined,
    shippingIncluded: form.shippingIncluded,
    customsDutyIncluded: form.customsDutyIncluded,
    sellerRating: form.sellerRating ?? undefined,
    sellerComments: form.sellerComments.trim() || undefined,
    sellerRepurchasePct:
      form.sellerRepurchasePct !== '' ? Number(form.sellerRepurchasePct) : undefined,
    ojeadorValidated: form.ojeadorValidated,
    spainSalesName: form.spainSalesName.trim() || undefined,
    spainSalesPhone: form.spainSalesPhone.trim() || undefined,
    spainSalesEmail: form.spainSalesEmail.trim() || undefined,
    spainSalesWhatsapp: form.spainSalesWhatsapp.trim() || undefined,
    tags: form.tags
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean),
    status,
  }
}

function handleSubmit(mode: 'draft' | 'publish'): void {
  for (let step = 0; step < steps.length; step += 1) {
    const error = validateStep(step)
    if (error) {
      formError.value = error
      currentStep.value = step
      return
    }
  }

  formError.value = null
  emit('submit', buildDto(mode === 'draft' ? 'draft' : 'open'), images.value, mode)
}
</script>

<template>
  <div class="space-y-6">
    <ol class="flex gap-2">
      <li
        v-for="(label, index) in steps"
        :key="label"
        class="flex flex-1 items-center gap-2"
      >
        <span
          class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold"
          :class="
            index === currentStep
              ? 'bg-indigo-600 text-white'
              : index < currentStep
                ? 'bg-indigo-100 text-indigo-700'
                : 'bg-slate-200 text-slate-500'
          "
        >
          {{ index + 1 }}
        </span>
        <span
          class="hidden text-sm font-medium sm:inline"
          :class="index === currentStep ? 'text-slate-900' : 'text-slate-500'"
        >
          {{ label }}
        </span>
        <div
          v-if="index < steps.length - 1"
          class="hidden h-px flex-1 bg-slate-200 sm:block"
        />
      </li>
    </ol>

    <form class="space-y-6" @submit.prevent>
      <!-- Paso 1: Producto -->
      <div
        v-show="currentStep === 0"
        class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div>
          <h2 class="text-lg font-semibold text-slate-900">Producto a importar</h2>
          <p class="mt-1 text-sm text-slate-600">
            Pega el enlace de AliExpress, 1688 o Alibaba y sube fotos del artículo.
          </p>
        </div>

        <AppInput
          v-model="form.productUrl"
          label="URL del producto en China"
          type="url"
          placeholder="https://es.aliexpress.com/item/..."
          required
        />

        <p
          v-if="detectedPlatform"
          class="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700"
        >
          Plataforma detectada: {{ platformLabels[detectedPlatform] }}
        </p>

        <div class="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <h3 class="text-sm font-semibold text-slate-900">Vendedor en la plataforma</h3>
            <p class="mt-1 text-xs text-slate-500">
              Copia la valoración y tus notas del vendedor chino para dar confianza a los compradores.
            </p>
          </div>

          <StarRatingInput v-model="form.sellerRating" label="Estrellas del vendedor" />

          <AppInput
            v-model="form.sellerRepurchasePct"
            label="Ratio de recompra (%)"
            type="number"
            placeholder="68"
          />
          <p class="-mt-2 text-xs text-slate-500">
            Porcentaje de clientes que repiten compra en la tienda (1688, Alibaba, etc.).
          </p>

          <label class="block space-y-1.5">
            <span class="text-sm font-medium text-slate-700">Comentarios del vendedor</span>
            <textarea
              v-model="form.sellerComments"
              rows="3"
              placeholder="Ej. Responde rápido, buen embalaje, tienda con muchas ventas..."
              class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>

          <label class="flex items-start gap-3 text-sm text-slate-700">
            <input
              v-model="form.ojeadorValidated"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>
              <span class="font-medium">Validado por comprador local (Ojeador)</span>
              <span class="mt-0.5 block text-xs text-slate-500">
                Marca si un ojeador en China ha comprobado el producto o al vendedor en persona.
              </span>
            </span>
          </label>
        </div>

        <div class="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div>
            <h3 class="text-sm font-semibold text-slate-900">Responsable de ventas España</h3>
            <p class="mt-1 text-xs text-slate-500">
              Persona de contacto del proveedor para pedidos y soporte en el mercado español.
            </p>
          </div>

          <div class="grid gap-4 sm:grid-cols-2">
            <AppInput
              v-model="form.spainSalesName"
              label="Nombre"
              placeholder="Ej. María Chen"
            />
            <AppInput
              v-model="form.spainSalesPhone"
              label="Teléfono"
              type="tel"
              placeholder="+34 600 000 000"
            />
            <AppInput
              v-model="form.spainSalesEmail"
              label="Email"
              type="email"
              placeholder="ventas.es@proveedor.com"
            />
            <AppInput
              v-model="form.spainSalesWhatsapp"
              label="WhatsApp"
              type="tel"
              placeholder="+34 600 000 000"
            />
          </div>
        </div>

        <AppInput
          v-model="form.title"
          label="Nombre del producto"
          placeholder="Ej. Auriculares Bluetooth TWS ANC"
          required
        />

        <label class="block space-y-1.5">
          <span class="text-sm font-medium text-slate-700">Descripción</span>
          <textarea
            v-model="form.description"
            rows="4"
            placeholder="Material, variantes, tallas, colores disponibles, notas para los compradores..."
            class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
          />
        </label>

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

        <div>
          <span class="mb-2 block text-sm font-medium text-slate-700">Fotos del producto</span>
          <ProductImageUpload v-model="images" />
        </div>
      </div>

      <!-- Paso 2: Importación -->
      <div
        v-show="currentStep === 1"
        class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div>
          <h2 class="text-lg font-semibold text-slate-900">Costes de importación</h2>
          <p class="mt-1 text-sm text-slate-600">
            Calcula el coste logístico por unidad y define el precio final en España.
          </p>
        </div>

        <ImportShippingCalculator @cost-per-unit="handleLogisticsCost" />

        <p
          v-if="logisticsCostPerUnit != null"
          class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Coste logístico estimado ({{ logisticsScenario }}):
          <strong>{{ formatEur(logisticsCostPerUnit) }}/ud</strong>
        </p>

        <div class="space-y-3">
          <h3 class="text-sm font-semibold text-slate-900">Desglose de costes por unidad</h3>
          <p class="text-sm text-slate-600">
            Indica el precio de compra y los impuestos o trámites para calcular el precio final en
            España.
          </p>
          <div class="grid gap-4 sm:grid-cols-2">
            <AppInput
              v-model="form.productCostEur"
              label="Precio de compra (€/ud)"
              type="number"
              placeholder="8.00"
            />
            <AppInput
              v-model="form.costIvaEur"
              label="Coste IVA (€/ud)"
              type="number"
              placeholder="1.68"
            />
            <AppInput
              v-model="form.costArancelesEur"
              label="Aranceles (€/ud)"
              type="number"
              placeholder="0.50"
            />
            <AppInput
              v-model="form.costCertificacionesEur"
              label="Certificaciones (€/ud)"
              type="number"
              placeholder="0.25"
            />
          </div>
        </div>

        <div
          v-if="hasImportCostBreakdown"
          class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm"
        >
          <h4 class="font-semibold text-slate-900">Resumen por unidad</h4>
          <dl class="mt-3 space-y-1.5 text-slate-600">
            <div v-if="importCostBreakdown.product > 0" class="flex justify-between gap-4">
              <dt>Compra</dt>
              <dd>{{ formatEur(importCostBreakdown.product) }}</dd>
            </div>
            <div v-if="importCostBreakdown.logistics > 0" class="flex justify-between gap-4">
              <dt>Logística</dt>
              <dd>{{ formatEur(importCostBreakdown.logistics) }}</dd>
            </div>
            <div v-if="importCostBreakdown.iva > 0" class="flex justify-between gap-4">
              <dt>IVA</dt>
              <dd>{{ formatEur(importCostBreakdown.iva) }}</dd>
            </div>
            <div v-if="importCostBreakdown.aranceles > 0" class="flex justify-between gap-4">
              <dt>Aranceles</dt>
              <dd>{{ formatEur(importCostBreakdown.aranceles) }}</dd>
            </div>
            <div
              v-if="importCostBreakdown.certificaciones > 0"
              class="flex justify-between gap-4"
            >
              <dt>Certificaciones</dt>
              <dd>{{ formatEur(importCostBreakdown.certificaciones) }}</dd>
            </div>
            <div
              v-if="suggestedUnitPrice != null"
              class="flex justify-between gap-4 border-t border-slate-200 pt-2 font-semibold text-slate-900"
            >
              <dt>Total sugerido</dt>
              <dd>{{ formatEur(suggestedUnitPrice) }}</dd>
            </div>
          </dl>
          <button
            v-if="suggestedUnitPrice != null"
            type="button"
            class="mt-3 text-sm font-medium text-indigo-600 hover:text-indigo-800"
            @click="applySuggestedUnitPrice"
          >
            Aplicar precio sugerido al precio por unidad
          </button>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <AppInput
            v-model="form.unitPriceEur"
            label="Precio por unidad (€)"
            type="number"
            placeholder="12.50"
            required
          />
          <AppInput
            v-model="form.unitPriceCny"
            label="Precio referencia (¥) — opcional"
            type="number"
            placeholder="89.00"
          />
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <AppInput
            v-model="form.minUnits"
            label="Mínimo de unidades"
            type="number"
            placeholder="20"
            required
          />
          <AppInput
            v-model="form.maxUnits"
            label="Máximo de unidades — opcional"
            type="number"
            placeholder="100"
          />
        </div>

        <div class="flex flex-col gap-3 rounded-xl bg-slate-50 p-4">
          <label class="flex items-start gap-3 text-sm text-slate-700">
            <input
              v-model="form.shippingIncluded"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>
              <span class="font-medium">Envío desde China incluido</span>
              <span class="mt-0.5 block text-xs text-slate-500">
                El precio por unidad ya contempla el transporte internacional.
              </span>
            </span>
          </label>
          <label class="flex items-start gap-3 text-sm text-slate-700">
            <input
              v-model="form.customsDutyIncluded"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>
              <span class="font-medium">Aduanas e IVA de importación incluidos</span>
              <span class="mt-0.5 block text-xs text-slate-500">
                Los compradores no pagarán extras en aduana.
              </span>
            </span>
          </label>
        </div>

        <div
          v-if="estimatedTotalAtMin"
          class="rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-800"
        >
          Pedido mínimo estimado:
          <strong>{{ formatEur(estimatedTotalAtMin) }}</strong>
          ({{ form.minUnits }} uds × {{ formatEur(Number(form.unitPriceEur)) }})
        </div>
      </div>

      <!-- Paso 3: Publicación -->
      <div
        v-show="currentStep === 2"
        class="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
      >
        <div>
          <h2 class="text-lg font-semibold text-slate-900">Publicar campaña</h2>
          <p class="mt-1 text-sm text-slate-600">
            Define el plazo para que otros se unan y revisa el resumen.
          </p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="block space-y-1.5">
            <span class="text-sm font-medium text-slate-700">Fecha límite para unirse</span>
            <input
              v-model="form.deadline"
              type="datetime-local"
              :min="minDeadline"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>
          <label class="block space-y-1.5">
            <span class="text-sm font-medium text-slate-700">Entrega estimada — opcional</span>
            <input
              v-model="form.estimatedDelivery"
              type="date"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
          </label>
        </div>

        <AppInput
          v-model="form.tags"
          label="Etiquetas (separadas por comas)"
          placeholder="electrónica, oferta, verano"
        />

        <div class="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
          <h3 class="font-semibold text-slate-900">Resumen</h3>
          <dl class="mt-3 space-y-2 text-slate-600">
            <div class="flex justify-between gap-4">
              <dt>Producto</dt>
              <dd class="text-right font-medium text-slate-900">{{ form.title || '—' }}</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt>Precio/unidad</dt>
              <dd class="font-medium text-slate-900">
                {{ form.unitPriceEur ? formatEur(Number(form.unitPriceEur)) : '—' }}
              </dd>
            </div>
            <div
              v-if="hasImportCostBreakdown"
              class="border-t border-slate-200 pt-2 text-xs text-slate-500"
            >
              <div
                v-if="importCostBreakdown.iva > 0"
                class="flex justify-between gap-4"
              >
                <dt>IVA/ud</dt>
                <dd>{{ formatEur(importCostBreakdown.iva) }}</dd>
              </div>
              <div
                v-if="importCostBreakdown.aranceles > 0"
                class="flex justify-between gap-4"
              >
                <dt>Aranceles/ud</dt>
                <dd>{{ formatEur(importCostBreakdown.aranceles) }}</dd>
              </div>
              <div
                v-if="importCostBreakdown.certificaciones > 0"
                class="flex justify-between gap-4"
              >
                <dt>Certificaciones/ud</dt>
                <dd>{{ formatEur(importCostBreakdown.certificaciones) }}</dd>
              </div>
            </div>
            <div class="flex justify-between gap-4">
              <dt>Mínimo</dt>
              <dd class="font-medium text-slate-900">{{ form.minUnits || '—' }} unidades</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt>Fotos</dt>
              <dd class="font-medium text-slate-900">{{ images.length }}</dd>
            </div>
            <div
              v-if="
                form.sellerRating != null ||
                form.sellerRepurchasePct !== '' ||
                form.sellerComments ||
                form.ojeadorValidated
              "
              class="border-t border-slate-200 pt-2"
            >
              <div v-if="form.sellerRating != null" class="flex justify-between gap-4">
                <dt>Vendedor</dt>
                <dd class="font-medium text-slate-900">{{ form.sellerRating }}/5</dd>
              </div>
              <div v-if="form.sellerRepurchasePct !== ''" class="flex justify-between gap-4">
                <dt>Recompra</dt>
                <dd class="font-medium text-slate-900">{{ form.sellerRepurchasePct }}%</dd>
              </div>
              <div v-if="form.ojeadorValidated" class="flex justify-between gap-4">
                <dt>Ojeador</dt>
                <dd class="font-medium text-emerald-700">Validado</dd>
              </div>
            </div>
            <div v-if="hasSpainSalesContact" class="border-t border-slate-200 pt-2">
              <div class="flex justify-between gap-4">
                <dt>Resp. ventas ES</dt>
                <dd class="text-right font-medium text-slate-900">
                  {{ form.spainSalesName || '—' }}
                </dd>
              </div>
              <div v-if="form.spainSalesPhone" class="flex justify-between gap-4 text-xs">
                <dt>Teléfono</dt>
                <dd>{{ form.spainSalesPhone }}</dd>
              </div>
            </div>
          </dl>
        </div>
      </div>

      <p v-if="formError || error" class="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
        {{ formError || error }}
      </p>

      <div class="flex flex-wrap items-center justify-between gap-3">
        <button
          v-if="currentStep > 0"
          type="button"
          class="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          @click="prevStep"
        >
          Anterior
        </button>
        <div v-else />

        <div class="flex flex-wrap gap-2">
          <AppButton
            v-if="currentStep === steps.length - 1"
            type="button"
            variant="secondary"
            :loading="loading"
            @click="handleSubmit('draft')"
          >
            Guardar borrador
          </AppButton>

          <AppButton
            v-if="currentStep < steps.length - 1"
            type="button"
            @click="nextStep"
          >
            Siguiente
          </AppButton>

          <AppButton
            v-else
            type="button"
            :loading="loading"
            @click="handleSubmit('publish')"
          >
            Publicar campaña
          </AppButton>
        </div>
      </div>
    </form>
  </div>
</template>
