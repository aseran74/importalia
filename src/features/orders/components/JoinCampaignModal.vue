<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Campaign } from '../../../types/campaign.types'
import type { Address } from '../../../types/user.types'
import type { Order } from '../../../types/order.types'
import { useOrderStore } from '../store/useOrderStore'
import { useAddressStore } from '../../auth/store/useAddressStore'
import { useCurrencyFormat } from '../../../shared/composables/useCurrencyFormat'

const props = defineProps<{
  modelValue: boolean
  campaign: Campaign
  addresses: Address[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
  success: [order: Order]
}>()

const orderStore = useOrderStore()
const addressStore = useAddressStore()
const { formatEur } = useCurrencyFormat()

const quantity = ref(1)
const shippingAddressId = ref('')
const notes = ref('')

const showAddressForm = ref(false)
const newAddress = reactive({
  label: '',
  street: '',
  city: '',
  postalCode: '',
  province: '',
})
const canSaveAddress = computed(
  () =>
    newAddress.label.trim() !== '' &&
    newAddress.street.trim() !== '' &&
    newAddress.city.trim() !== '' &&
    newAddress.postalCode.trim() !== '' &&
    newAddress.province.trim() !== '',
)

async function saveAddress(): Promise<void> {
  if (!canSaveAddress.value || addressStore.loading) {
    return
  }

  try {
    const created = await addressStore.create({
      label: newAddress.label.trim(),
      street: newAddress.street.trim(),
      city: newAddress.city.trim(),
      postalCode: newAddress.postalCode.trim(),
      province: newAddress.province.trim(),
      isDefault: props.addresses.length === 0,
    })

    shippingAddressId.value = created.id
    showAddressForm.value = false
    newAddress.label = ''
    newAddress.street = ''
    newAddress.city = ''
    newAddress.postalCode = ''
    newAddress.province = ''
  } catch {
    // El error queda en addressStore.error
  }
}

const maxQuantity = computed(() => {
  if (!props.campaign.maxUnits) {
    return 99
  }

  const remaining = props.campaign.maxUnits - props.campaign.currentUnits
  return Math.max(1, remaining)
})

const unitPrice = computed(() => props.campaign.unitPriceEur)
const subtotal = computed(() => quantity.value * unitPrice.value)
const canSubmit = computed(
  () =>
    props.addresses.length > 0 &&
    shippingAddressId.value !== '' &&
    quantity.value >= 1 &&
    quantity.value <= maxQuantity.value &&
    !orderStore.loading,
)

function close(): void {
  emit('update:modelValue', false)
}

function resetForm(): void {
  quantity.value = 1
  notes.value = ''
  shippingAddressId.value =
    props.addresses.find((address) => address.isDefault)?.id ?? props.addresses[0]?.id ?? ''
  orderStore.clearError()
}

async function handleSubmit(): Promise<void> {
  if (!canSubmit.value) {
    return
  }

  try {
    const order = await orderStore.joinCampaign({
      campaignId: props.campaign.id,
      quantity: quantity.value,
      shippingAddressId: shippingAddressId.value,
      notes: notes.value.trim() || undefined,
    })

    emit('success', order)
    close()
  } catch {
    // El error queda en orderStore.error
  }
}

watch(
  () => props.modelValue,
  (isOpen) => {
    if (isOpen) {
      resetForm()
    }
  },
)

watch(
  () => props.addresses,
  () => {
    if (!shippingAddressId.value) {
      resetForm()
    }
  },
  { immediate: true },
)
</script>

<template>
  <Teleport to="body">
    <div
      v-if="modelValue"
      class="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      @click.self="close"
    >
      <div
        class="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-white shadow-xl sm:rounded-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="join-campaign-title"
      >
        <div class="border-b border-slate-200 px-5 py-4">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 id="join-campaign-title" class="text-lg font-semibold text-slate-900">
                Unirse a la campaña
              </h2>
              <p class="mt-1 line-clamp-2 text-sm text-slate-600">
                {{ campaign.title }}
              </p>
            </div>
            <button
              type="button"
              class="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Cerrar"
              @click="close"
            >
              ✕
            </button>
          </div>
        </div>

        <div class="space-y-5 overflow-y-auto px-5 py-5">
          <div>
            <label for="quantity" class="mb-2 block text-sm font-medium text-slate-700">
              Cantidad de unidades
            </label>
            <div class="flex items-center gap-3">
              <button
                type="button"
                class="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-lg font-semibold text-slate-700 disabled:opacity-40"
                :disabled="quantity <= 1"
                @click="quantity--"
              >
                −
              </button>
              <input
                id="quantity"
                v-model.number="quantity"
                type="number"
                min="1"
                :max="maxQuantity"
                class="h-10 w-20 rounded-xl border border-slate-300 text-center text-base font-semibold text-slate-900"
              />
              <button
                type="button"
                class="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-300 text-lg font-semibold text-slate-700 disabled:opacity-40"
                :disabled="quantity >= maxQuantity"
                @click="quantity++"
              >
                +
              </button>
            </div>
            <p class="mt-2 text-xs text-slate-500">
              Máximo disponible: {{ maxQuantity }} unidades
            </p>
          </div>

          <div>
            <div class="mb-2 flex items-center justify-between">
              <label for="address" class="block text-sm font-medium text-slate-700">
                Dirección de envío
              </label>
              <button
                v-if="addresses.length > 0"
                type="button"
                class="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                @click="showAddressForm = !showAddressForm"
              >
                {{ showAddressForm ? 'Cancelar' : 'Añadir nueva' }}
              </button>
            </div>

            <select
              v-if="addresses.length > 0 && !showAddressForm"
              id="address"
              v-model="shippingAddressId"
              class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
            >
              <option v-for="address in addresses" :key="address.id" :value="address.id">
                {{ address.label }} — {{ address.street }}, {{ address.city }}
              </option>
            </select>

            <p
              v-else-if="addresses.length === 0 && !showAddressForm"
              class="rounded-xl bg-amber-50 px-3 py-3 text-sm text-amber-800"
            >
              No tienes direcciones guardadas.
              <button
                type="button"
                class="font-semibold text-amber-900 underline"
                @click="showAddressForm = true"
              >
                Añadir una ahora
              </button>
            </p>

            <div v-if="showAddressForm" class="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
              <input
                v-model="newAddress.label"
                type="text"
                placeholder="Etiqueta (Casa, Trabajo...)"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                v-model="newAddress.street"
                type="text"
                placeholder="Calle y número"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div class="grid grid-cols-2 gap-2.5">
                <input
                  v-model="newAddress.postalCode"
                  type="text"
                  placeholder="Código postal"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  v-model="newAddress.city"
                  type="text"
                  placeholder="Ciudad"
                  class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <input
                v-model="newAddress.province"
                type="text"
                placeholder="Provincia"
                class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <p v-if="addressStore.error" class="text-xs text-red-600">
                {{ addressStore.error }}
              </p>
              <button
                type="button"
                class="w-full rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                :disabled="!canSaveAddress || addressStore.loading"
                @click="saveAddress"
              >
                {{ addressStore.loading ? 'Guardando...' : 'Guardar dirección' }}
              </button>
            </div>
          </div>

          <div>
            <label for="notes" class="mb-2 block text-sm font-medium text-slate-700">
              Notas para el organizador (opcional)
            </label>
            <textarea
              id="notes"
              v-model="notes"
              rows="3"
              maxlength="300"
              placeholder="Talla, color, instrucciones especiales..."
              class="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm text-slate-900"
            />
          </div>

          <div class="rounded-xl bg-slate-50 px-4 py-3">
            <div class="flex items-center justify-between text-sm text-slate-600">
              <span>Precio unitario</span>
              <span>{{ formatEur(unitPrice) }}</span>
            </div>
            <div class="mt-2 flex items-center justify-between text-base font-semibold text-slate-900">
              <span>Total estimado</span>
              <span>{{ formatEur(subtotal) }}</span>
            </div>
          </div>

          <p v-if="orderStore.error" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {{ orderStore.error }}
          </p>
        </div>

        <div class="border-t border-slate-200 px-5 py-4">
          <button
            type="button"
            class="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            :disabled="!canSubmit"
            @click="handleSubmit"
          >
            {{ orderStore.loading ? 'Procesando...' : 'Confirmar pedido' }}
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>
