<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import AppButton from '@/shared/components/AppButton.vue'
import AppInput from '@/shared/components/AppInput.vue'
import StarRatingInput from '@/shared/components/StarRatingInput.vue'
import ProductImageUpload from '@/features/campaigns/components/ProductImageUpload.vue'
import ImportShippingCalculator from '@/features/campaigns/components/ImportShippingCalculator.vue'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'
import { COSTE_CONTENEDOR_COMPLETO_EUR } from '@/shared/utils/shippingCostCalculator'
import type {
  Campaign,
  CampaignCategory,
  CreateCampaignDTO,
  DeliveryPort,
} from '@/types/campaign.types'
import type { SupplierPlatform } from '@/types/supplier.types'

const emit = defineEmits<{
  submit: [
    dto: CreateCampaignDTO,
    images: File[],
    mode: 'draft' | 'publish',
    existingImageUrls: string[],
  ]
}>()

const props = withDefaults(defineProps<{
  loading?: boolean
  error?: string | null
  initialCampaign?: Campaign | null
  submitLabel?: string
  draftLabel?: string
  requireImages?: boolean
}>(), {
  submitLabel: 'Publicar campaña',
  draftLabel: 'Guardar borrador',
  requireImages: true,
})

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

const deliveryPorts: { value: DeliveryPort; label: string }[] = [
  { value: 'algeciras', label: 'Algeciras' },
  { value: 'valencia', label: 'Valencia' },
  { value: 'barcelona', label: 'Barcelona' },
  { value: 'bilbao', label: 'Bilbao' },
  { value: 'cartagena', label: 'Cartagena' },
  { value: 'las_palmas', label: 'Las Palmas' },
]

const DEFAULT_CUSTOMS_PERCENT = 7
const DEFAULT_IVA_PERCENT = 21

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
  transportTotalEur: COSTE_CONTENEDOR_COMPLETO_EUR as string | number,
  costLogisticsEur: '' as string | number,
  customsTotalEur: '' as string | number,
  customsPct: DEFAULT_CUSTOMS_PERCENT as string | number,
  ivaPct: DEFAULT_IVA_PERCENT as string | number,
  costIvaEur: '' as string | number,
  costArancelesEur: '' as string | number,
  certificationsRequired: false,
  certificationsTotalEur: '' as string | number,
  costCertificacionesEur: '' as string | number,
  deliveryPort: '' as DeliveryPort | '',
  containerUnits: '' as string | number,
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
  ojeadorName: '',
  ojeadorLocation: '',
  ojeadorRating: null as number | null,
  ojeadorComments: '',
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
const existingImageUrls = ref<string[]>([])
const formError = ref<string | null>(null)
const logisticsCostPerUnit = ref<number | null>(null)
const logisticsScenario = ref<string | null>(null)

function parseAmount(value: string | number): number {
  const amount = Number(value)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100
}

function unitsForCostSplit(): number {
  const calculatedUnits = Number(form.containerUnits)
  const minUnits = Number(form.minUnits)
  if (Number.isFinite(calculatedUnits) && calculatedUnits > 0) return calculatedUnits
  if (Number.isFinite(minUnits) && minUnits > 0) return minUnits
  return 0
}

function splitTotalByUnits(total: string | number): number {
  const units = unitsForCostSplit()
  if (units <= 0) return 0
  return roundMoney(parseAmount(total) / units)
}

function handleLogisticsCost(
  cost: number,
  scenario: 'medio_contenedor' | 'contenedor_entero',
  total: number,
  units: number,
): void {
  logisticsCostPerUnit.value = cost
  logisticsScenario.value =
    scenario === 'medio_contenedor' ? 'medio contenedor' : 'contenedor entero'
  form.transportTotalEur = roundMoney(total)
  form.costLogisticsEur = roundMoney(cost)
  form.containerUnits = units
}

const importCostBreakdown = computed(() => ({
  product: parseAmount(form.productCostEur),
  aranceles: parseAmount(form.costArancelesEur),
  iva: parseAmount(form.costIvaEur),
  logistics: parseAmount(form.costLogisticsEur),
  certificaciones: form.certificationsRequired ? parseAmount(form.costCertificacionesEur) : 0,
}))

const portPickupTotalPerUnit = computed(() => {
  const { product, aranceles, iva, logistics, certificaciones } = importCostBreakdown.value
  const total = product + aranceles + iva + logistics + certificaciones
  return total > 0 ? roundMoney(total) : null
})

const hasImportCostBreakdown = computed(() => portPickupTotalPerUnit.value != null)

function recalculateDerivedCosts(): void {
  const productCost = parseAmount(form.productCostEur)
  const customsPct = parseAmount(form.customsPct) || DEFAULT_CUSTOMS_PERCENT
  const ivaPct = parseAmount(form.ivaPct) || DEFAULT_IVA_PERCENT
  const units = unitsForCostSplit()

  if (productCost > 0) {
    form.costArancelesEur = roundMoney(productCost * (customsPct / 100))
    form.costIvaEur = roundMoney(productCost * (ivaPct / 100))
    if (units > 0) {
      form.customsTotalEur = roundMoney(parseAmount(form.costArancelesEur) * units)
    }
  } else {
    form.costArancelesEur = ''
    form.costIvaEur = ''
    if (!parseAmount(form.customsTotalEur)) {
      form.customsTotalEur = ''
    }
  }

  if (parseAmount(form.transportTotalEur) > 0) {
    applyTransportUnitCost()
  }

  if (form.certificationsRequired) {
    applyCertificationsUnitCost()
  } else {
    form.certificationsTotalEur = ''
    form.costCertificacionesEur = ''
  }

  if (portPickupTotalPerUnit.value != null) {
    form.unitPriceEur = portPickupTotalPerUnit.value
  }
}

function applyTransportUnitCost(): void {
  const cost = splitTotalByUnits(form.transportTotalEur)
  if (cost > 0) {
    form.costLogisticsEur = cost
    logisticsCostPerUnit.value = cost
  }
}

function applyCertificationsUnitCost(): void {
  const cost = splitTotalByUnits(form.certificationsTotalEur)
  if (cost > 0) {
    form.costCertificacionesEur = cost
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

function toDateTimeLocal(date: Date): string {
  const local = new Date(date)
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset())
  return local.toISOString().slice(0, 16)
}

function toDateInput(date?: Date): string {
  if (!date) return ''
  const local = new Date(date)
  local.setMinutes(local.getMinutes() - local.getTimezoneOffset())
  return local.toISOString().slice(0, 10)
}

function hydrateFromCampaign(campaign: Campaign): void {
  form.title = campaign.title
  form.description = campaign.description
  form.productUrl = campaign.productUrl
  form.category = campaign.category
  form.unitPriceEur = campaign.unitPriceEur
  form.unitPriceCny = campaign.unitPriceCny ?? ''
  form.transportTotalEur = campaign.transportTotalEur ?? COSTE_CONTENEDOR_COMPLETO_EUR
  form.costLogisticsEur = campaign.costLogisticsEur ?? ''
  form.customsTotalEur = campaign.customsTotalEur ?? ''
  form.customsPct = DEFAULT_CUSTOMS_PERCENT
  form.ivaPct = DEFAULT_IVA_PERCENT
  form.costIvaEur = campaign.costIvaEur ?? ''
  form.costArancelesEur = campaign.costArancelesEur ?? ''
  if (campaign.costArancelesEur != null && campaign.costArancelesEur > 0) {
    form.productCostEur = roundMoney(campaign.costArancelesEur / (DEFAULT_CUSTOMS_PERCENT / 100))
  } else {
    const knownCosts =
      (campaign.costLogisticsEur ?? 0) +
      (campaign.costIvaEur ?? 0) +
      (campaign.costArancelesEur ?? 0) +
      (campaign.costCertificacionesEur ?? 0)
    const estimatedProduct = campaign.unitPriceEur - knownCosts
    form.productCostEur = estimatedProduct > 0 ? roundMoney(estimatedProduct) : ''
  }
  form.certificationsRequired = campaign.certificationsRequired ?? false
  form.certificationsTotalEur = campaign.certificationsTotalEur ?? ''
  form.costCertificacionesEur = campaign.costCertificacionesEur ?? ''
  form.deliveryPort = campaign.deliveryPort ?? ''
  form.containerUnits = campaign.containerUnits ?? ''
  form.minUnits = campaign.minUnits
  form.maxUnits = campaign.maxUnits ?? ''
  form.deadline = toDateTimeLocal(campaign.deadline)
  form.estimatedDelivery = toDateInput(campaign.estimatedDelivery)
  form.shippingIncluded = campaign.shippingIncluded
  form.customsDutyIncluded = campaign.customsDutyIncluded
  form.sellerRating = campaign.sellerRating ?? null
  form.sellerComments = campaign.sellerComments ?? ''
  form.sellerRepurchasePct = campaign.sellerRepurchasePct ?? ''
  form.ojeadorValidated = campaign.ojeadorValidated ?? false
  form.ojeadorName = campaign.ojeadorName ?? ''
  form.ojeadorLocation = campaign.ojeadorLocation ?? ''
  form.ojeadorRating = campaign.ojeadorRating ?? null
  form.ojeadorComments = campaign.ojeadorComments ?? ''
  form.spainSalesName = campaign.spainSalesName ?? ''
  form.spainSalesPhone = campaign.spainSalesPhone ?? ''
  form.spainSalesEmail = campaign.spainSalesEmail ?? ''
  form.spainSalesWhatsapp = campaign.spainSalesWhatsapp ?? ''
  form.tags = campaign.tags.join(', ')
  logisticsCostPerUnit.value = campaign.costLogisticsEur ?? null
  logisticsScenario.value = campaign.costLogisticsEur != null ? 'coste guardado' : null
  images.value = []
  existingImageUrls.value = [...campaign.images]
}

watch(
  () => [
    form.productCostEur,
    form.customsPct,
    form.ivaPct,
    form.transportTotalEur,
    form.containerUnits,
    form.minUnits,
    form.certificationsTotalEur,
    form.certificationsRequired,
    logisticsCostPerUnit.value,
  ],
  () => {
    recalculateDerivedCosts()
  },
)

watch(
  () => props.initialCampaign,
  (campaign) => {
    if (campaign) {
      hydrateFromCampaign(campaign)
    }
  },
  { immediate: true },
)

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
    if (props.requireImages && existingImageUrls.value.length + images.value.length === 0) {
      return 'Sube al menos una foto del producto'
    }
    if (form.sellerRepurchasePct !== '') {
      const pct = Number(form.sellerRepurchasePct)
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        return 'El ratio de recompra debe ser un porcentaje entre 0 y 100'
      }
    }
    if (form.ojeadorRating != null && (form.ojeadorRating < 0 || form.ojeadorRating > 5)) {
      return 'La valoración del ojeador debe estar entre 0 y 5 estrellas'
    }
    const email = form.spainSalesEmail.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return 'El email del responsable de ventas no es válido'
    }
    return null
  }

  if (step === 1) {
    if (parseAmount(form.productCostEur) <= 0) {
      return 'Indica el precio de compra en fábrica (€/ud)'
    }
    if (Number(form.unitPriceEur) <= 0) return 'Completa el desglose para calcular el precio en puerto'
    if (Number(form.minUnits) <= 0) return 'Indica el mínimo de unidades para activar el pedido'
    if (!form.deliveryPort) return 'Selecciona el puerto de entrega en España'
    if (form.customsPct !== '') {
      const customsPct = Number(form.customsPct)
      if (!Number.isFinite(customsPct) || customsPct < 0 || customsPct > 100) {
        return 'El porcentaje de aranceles debe estar entre 0 y 100'
      }
    }
    if (form.ivaPct !== '') {
      const ivaPct = Number(form.ivaPct)
      if (!Number.isFinite(ivaPct) || ivaPct < 0 || ivaPct > 100) {
        return 'El porcentaje de IVA debe estar entre 0 y 100'
      }
    }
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
    transportTotalEur: parseAmount(form.transportTotalEur) || undefined,
    costLogisticsEur: parseAmount(form.costLogisticsEur) || undefined,
    customsTotalEur: parseAmount(form.customsTotalEur) || undefined,
    costIvaEur: parseAmount(form.costIvaEur) || undefined,
    costArancelesEur: parseAmount(form.costArancelesEur) || undefined,
    certificationsRequired: form.certificationsRequired,
    certificationsTotalEur: form.certificationsRequired
      ? parseAmount(form.certificationsTotalEur) || undefined
      : undefined,
    costCertificacionesEur: form.certificationsRequired
      ? parseAmount(form.costCertificacionesEur) || undefined
      : undefined,
    deliveryPort: form.deliveryPort || undefined,
    containerUnits: form.containerUnits !== '' ? Number(form.containerUnits) : undefined,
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
    ojeadorName: form.ojeadorName.trim() || undefined,
    ojeadorLocation: form.ojeadorLocation.trim() || undefined,
    ojeadorRating: form.ojeadorRating ?? undefined,
    ojeadorComments: form.ojeadorComments.trim() || undefined,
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
  emit(
    'submit',
    buildDto(mode === 'draft' ? 'draft' : 'open'),
    images.value,
    mode,
    existingImageUrls.value,
  )
}
</script>

<template>
  <div class="import-form-dark space-y-6">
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

          <div
            v-if="form.ojeadorValidated"
            class="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            <div>
              <h4 class="text-sm font-semibold text-slate-900">Datos del Ojeador</h4>
              <p class="mt-1 text-xs text-slate-500">
                Añade quién ha revisado el producto y su valoración real tras la inspección.
              </p>
            </div>

            <div class="grid gap-4 sm:grid-cols-2">
              <AppInput
                v-model="form.ojeadorName"
                label="Nombre del Ojeador"
                placeholder="Ej. Laura Wang"
              />
              <AppInput
                v-model="form.ojeadorLocation"
                label="Ubicación"
                placeholder="Ej. Shenzhen, China"
              />
            </div>

            <StarRatingInput v-model="form.ojeadorRating" label="Estrellas del Ojeador" />

            <label class="block space-y-1.5">
              <span class="text-sm font-medium text-slate-700">Comentarios del Ojeador</span>
              <textarea
                v-model="form.ojeadorComments"
                rows="3"
                placeholder="Ej. Producto probado, acabados correctos, embalaje mejorable..."
                class="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              />
            </label>
          </div>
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
          <ProductImageUpload
            v-model="images"
            v-model:existing-urls="existingImageUrls"
          />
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
            Parte del precio de compra, aplica aranceles e IVA, suma el transporte y obtén el coste
            exacto por unidad para recoger en puerto.
          </p>
        </div>

        <div class="space-y-4">
          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Paso 1</p>
            <AppInput
              v-model="form.productCostEur"
              label="Precio de compra en fábrica (€/ud)"
              type="number"
              placeholder="100.00"
              required
            />
          </div>

          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Paso 2</p>
            <div class="grid gap-4 sm:grid-cols-2">
              <AppInput
                v-model="form.customsPct"
                :label="`Aranceles (% sobre compra, por defecto ${DEFAULT_CUSTOMS_PERCENT}%)`"
                type="number"
                placeholder="7"
              />
              <div class="flex flex-col justify-end">
                <span class="text-sm font-medium text-slate-700">Aranceles por unidad</span>
                <p class="mt-1 text-2xl font-bold text-slate-900">
                  {{
                    importCostBreakdown.aranceles > 0
                      ? formatEur(importCostBreakdown.aranceles)
                      : '—'
                  }}
                </p>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Paso 3</p>
            <div class="grid gap-4 sm:grid-cols-2">
              <AppInput
                v-model="form.ivaPct"
                :label="`IVA importación (% sobre compra, por defecto ${DEFAULT_IVA_PERCENT}%)`"
                type="number"
                placeholder="21"
              />
              <div class="flex flex-col justify-end">
                <span class="text-sm font-medium text-slate-700">IVA por unidad</span>
                <p class="mt-1 text-2xl font-bold text-slate-900">
                  {{ importCostBreakdown.iva > 0 ? formatEur(importCostBreakdown.iva) : '—' }}
                </p>
              </div>
            </div>
          </div>

          <div class="rounded-xl border border-slate-200 bg-white p-4">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-500">Paso 4</p>
            <p class="mb-3 text-sm text-slate-600">
              Calcula el transporte marítimo según las medidas del embalaje. El coste se reparte
              entre las unidades del contenedor.
            </p>
            <ImportShippingCalculator @cost-per-unit="handleLogisticsCost" />
          </div>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <label class="block space-y-1.5">
            <span class="text-sm font-medium text-slate-700">Puerto de entrega en España</span>
            <select
              v-model="form.deliveryPort"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
              required
            >
              <option value="" disabled>Selecciona puerto</option>
              <option v-for="port in deliveryPorts" :key="port.value" :value="port.value">
                {{ port.label }}
              </option>
            </select>
          </label>

          <AppInput
            v-model="form.containerUnits"
            label="Unidades calculadas en contenedor"
            type="number"
            placeholder="Se rellena con la calculadora"
          />
        </div>

        <p
          v-if="logisticsCostPerUnit != null"
          class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          Transporte marítimo ({{ logisticsScenario }}):
          <strong>{{ formatEur(logisticsCostPerUnit) }}/ud</strong>
          <span v-if="form.containerUnits" class="ml-1">
            · {{ Number(form.containerUnits).toLocaleString('es-ES') }} uds en contenedor
          </span>
          <span v-if="parseAmount(form.transportTotalEur) > 0" class="ml-1">
            · {{ formatEur(parseAmount(form.transportTotalEur)) }} total
          </span>
        </p>

        <div class="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <label class="flex items-start gap-3 text-sm text-slate-700">
            <input
              v-model="form.certificationsRequired"
              type="checkbox"
              class="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600"
            />
            <span>
              <span class="font-medium">Paso 5 — Certificaciones u homologaciones (opcional)</span>
              <span class="mt-0.5 block text-xs text-slate-500">
                CE, homologación, ensayos técnicos u otra documentación para vender en España.
              </span>
            </span>
          </label>

          <div v-if="form.certificationsRequired" class="grid gap-4 sm:grid-cols-2">
            <AppInput
              v-model="form.certificationsTotalEur"
              label="Certificaciones total campaña (€)"
              type="number"
              placeholder="900"
            />
            <div class="flex flex-col justify-end">
              <span class="text-sm font-medium text-slate-700">Certificaciones por unidad</span>
              <p class="mt-1 text-2xl font-bold text-slate-900">
                {{
                  importCostBreakdown.certificaciones > 0
                    ? formatEur(importCostBreakdown.certificaciones)
                    : '—'
                }}
              </p>
            </div>
          </div>
        </div>

        <div
          v-if="portPickupTotalPerUnit != null"
          class="port-pickup-total rounded-2xl border border-indigo-500/30 bg-slate-900/90 p-5 text-white"
        >
          <h3 class="text-sm font-semibold uppercase tracking-wide text-white">
            Coste total recogida en puerto
          </h3>
          <p class="mt-2 text-3xl font-bold text-white">
            {{ formatEur(portPickupTotalPerUnit) }}
            <span class="text-base font-medium text-slate-300">/ unidad</span>
          </p>
          <dl class="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm text-white">
            <div class="flex justify-between gap-4">
              <dt>Compra fábrica</dt>
              <dd>{{ formatEur(importCostBreakdown.product) }}</dd>
            </div>
            <div v-if="importCostBreakdown.aranceles > 0" class="flex justify-between gap-4">
              <dt>+ Aranceles ({{ form.customsPct }}%)</dt>
              <dd>{{ formatEur(importCostBreakdown.aranceles) }}</dd>
            </div>
            <div v-if="importCostBreakdown.iva > 0" class="flex justify-between gap-4">
              <dt>+ IVA ({{ form.ivaPct }}%)</dt>
              <dd>{{ formatEur(importCostBreakdown.iva) }}</dd>
            </div>
            <div v-if="importCostBreakdown.logistics > 0" class="flex justify-between gap-4">
              <dt>+ Transporte marítimo</dt>
              <dd>{{ formatEur(importCostBreakdown.logistics) }}</dd>
            </div>
            <div
              v-if="importCostBreakdown.certificaciones > 0"
              class="flex justify-between gap-4"
            >
              <dt>+ Certificaciones</dt>
              <dd>{{ formatEur(importCostBreakdown.certificaciones) }}</dd>
            </div>
          </dl>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <AppInput
            v-model="form.unitPriceEur"
            label="Precio de campaña (€/ud) — se rellena con el total en puerto"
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
              <dt>Precio/unidad (puerto)</dt>
              <dd class="font-medium text-slate-900">
                {{ form.unitPriceEur ? formatEur(Number(form.unitPriceEur)) : '—' }}
              </dd>
            </div>
            <div
              v-if="parseAmount(form.productCostEur) > 0"
              class="flex justify-between gap-4 text-xs text-slate-500"
            >
              <dt>Compra fábrica</dt>
              <dd>{{ formatEur(parseAmount(form.productCostEur)) }}</dd>
            </div>
            <div v-if="form.deliveryPort" class="flex justify-between gap-4">
              <dt>Puerto</dt>
              <dd class="font-medium text-slate-900">
                {{ deliveryPorts.find((port) => port.value === form.deliveryPort)?.label }}
              </dd>
            </div>
            <div v-if="form.containerUnits" class="flex justify-between gap-4">
              <dt>Uds contenedor</dt>
              <dd class="font-medium text-slate-900">
                {{ Number(form.containerUnits).toLocaleString('es-ES') }}
              </dd>
            </div>
            <div
              v-if="hasImportCostBreakdown"
              class="border-t border-slate-200 pt-2 text-xs text-slate-500"
            >
              <div
                v-if="parseAmount(form.transportTotalEur) > 0"
                class="flex justify-between gap-4"
              >
                <dt>Transporte total</dt>
                <dd>{{ formatEur(parseAmount(form.transportTotalEur)) }}</dd>
              </div>
              <div
                v-if="importCostBreakdown.logistics > 0"
                class="flex justify-between gap-4"
              >
                <dt>Transporte/ud</dt>
                <dd>{{ formatEur(importCostBreakdown.logistics) }}</dd>
              </div>
              <div
                v-if="parseAmount(form.customsTotalEur) > 0"
                class="flex justify-between gap-4"
              >
                <dt>Aduanas total</dt>
                <dd>{{ formatEur(parseAmount(form.customsTotalEur)) }}</dd>
              </div>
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
                <dt>Aduanas/ud</dt>
                <dd>{{ formatEur(importCostBreakdown.aranceles) }}</dd>
              </div>
              <div
                v-if="form.certificationsRequired && parseAmount(form.certificationsTotalEur) > 0"
                class="flex justify-between gap-4"
              >
                <dt>Cert./homolog. total</dt>
                <dd>{{ formatEur(parseAmount(form.certificationsTotalEur)) }}</dd>
              </div>
              <div
                v-if="importCostBreakdown.certificaciones > 0"
                class="flex justify-between gap-4"
              >
                <dt>Cert./homolog. /ud</dt>
                <dd>{{ formatEur(importCostBreakdown.certificaciones) }}</dd>
              </div>
            </div>
            <div class="flex justify-between gap-4">
              <dt>Mínimo</dt>
              <dd class="font-medium text-slate-900">{{ form.minUnits || '—' }} unidades</dd>
            </div>
            <div class="flex justify-between gap-4">
              <dt>Fotos</dt>
              <dd class="font-medium text-slate-900">
                {{ existingImageUrls.length + images.length }}
              </dd>
            </div>
            <div
              v-if="
                form.sellerRating != null ||
                form.sellerRepurchasePct !== '' ||
                form.sellerComments ||
                form.ojeadorValidated ||
                form.ojeadorName ||
                form.ojeadorRating != null ||
                form.ojeadorComments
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
              <div v-if="form.ojeadorName" class="flex justify-between gap-4">
                <dt>Nombre Ojeador</dt>
                <dd class="text-right font-medium text-slate-900">{{ form.ojeadorName }}</dd>
              </div>
              <div v-if="form.ojeadorRating != null" class="flex justify-between gap-4">
                <dt>Valoración Ojeador</dt>
                <dd class="font-medium text-slate-900">{{ form.ojeadorRating }}/5</dd>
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
            {{ draftLabel }}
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
            {{ submitLabel }}
          </AppButton>
        </div>
      </div>
    </form>
  </div>
</template>

<style scoped>
.import-form-dark :deep(.bg-white),
.import-form-dark :deep(.bg-slate-50) {
  border-color: rgb(255 255 255 / 0.1);
  background: linear-gradient(135deg, rgb(15 23 42 / 0.94), rgb(8 18 36 / 0.96));
}

.import-form-dark :deep(.border-slate-200),
.import-form-dark :deep(.border-slate-100),
.import-form-dark :deep(.border-slate-300) {
  border-color: rgb(255 255 255 / 0.12);
}

.import-form-dark :deep(.text-slate-900),
.import-form-dark :deep(.text-slate-800),
.import-form-dark :deep(.text-slate-700) {
  color: rgb(241 245 249);
}

.import-form-dark :deep(.text-slate-600),
.import-form-dark :deep(.text-slate-500) {
  color: rgb(203 213 225 / 0.82);
}

.import-form-dark :deep(input:not([type='checkbox'])),
.import-form-dark :deep(textarea),
.import-form-dark :deep(select) {
  border-color: rgb(148 163 184 / 0.24);
  background-color: rgb(2 6 23 / 0.48);
  color: rgb(248 250 252);
}

.import-form-dark :deep(input:not([type='checkbox'])::placeholder),
.import-form-dark :deep(textarea::placeholder) {
  color: rgb(148 163 184 / 0.75);
}

.import-form-dark :deep(input:not([type='checkbox']):focus),
.import-form-dark :deep(textarea:focus),
.import-form-dark :deep(select:focus) {
  border-color: rgb(251 191 36 / 0.72);
  box-shadow: 0 0 0 2px rgb(251 191 36 / 0.18);
}

.import-form-dark :deep(option) {
  background-color: rgb(15 23 42);
  color: rgb(248 250 252);
}

.import-form-dark :deep(.bg-emerald-50) {
  border-color: rgb(16 185 129 / 0.28);
  background: rgb(6 78 59 / 0.28);
}

.import-form-dark :deep(.text-emerald-800),
.import-form-dark :deep(.text-emerald-700) {
  color: rgb(110 231 183);
}

.import-form-dark :deep(.bg-indigo-50) {
  border-color: rgb(251 191 36 / 0.28);
  background: rgb(120 53 15 / 0.28);
}

.import-form-dark :deep(.text-indigo-800),
.import-form-dark :deep(.text-indigo-700),
.import-form-dark :deep(.text-indigo-600) {
  color: rgb(252 211 77);
}

.import-form-dark :deep(.bg-amber-50) {
  background: rgb(120 53 15 / 0.26);
}

.import-form-dark :deep(.text-amber-800),
.import-form-dark :deep(.text-amber-700) {
  color: rgb(253 230 138);
}

.import-form-dark .port-pickup-total,
.import-form-dark .port-pickup-total :deep(dt),
.import-form-dark .port-pickup-total :deep(dd),
.import-form-dark .port-pickup-total :deep(h3),
.import-form-dark .port-pickup-total :deep(p) {
  color: rgb(255 255 255);
}

.import-form-dark .port-pickup-total :deep(.text-slate-300) {
  color: rgb(203 213 225);
}
</style>
