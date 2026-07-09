<script setup lang="ts">
import { reactive, ref } from 'vue'
import AppButton from '@/shared/components/AppButton.vue'
import AppInput from '@/shared/components/AppInput.vue'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'
import {
  calcularCosteLogistico,
  type ShippingCalcResult,
} from '@/shared/utils/shippingCostCalculator'

const emit = defineEmits<{
  'cost-per-unit': [
    value: number,
    scenario: 'medio_contenedor' | 'contenedor_entero',
    total: number,
    units: number,
  ]
}>()

const { formatEur } = useCurrencyFormat()

const form = reactive({
  largo_cm: '' as string | number,
  ancho_cm: '' as string | number,
  alto_cm: '' as string | number,
  peso_kg: '' as string | number,
})

const result = ref<ShippingCalcResult | null>(null)
const error = ref<string | null>(null)
const loading = ref(false)

function handleCalculate(): void {
  error.value = null
  result.value = null
  loading.value = true

  try {
    const peso =
      form.peso_kg !== '' && form.peso_kg != null ? Number(form.peso_kg) : null

    const output = calcularCosteLogistico({
      largo_cm: Number(form.largo_cm),
      ancho_cm: Number(form.ancho_cm),
      alto_cm: Number(form.alto_cm),
      peso_kg: peso,
    })

    result.value = output

    const mejorEscenario = output.scenarios.reduce((best, current) =>
      current.costePorUnidadEur < best.costePorUnidadEur ? current : best,
    )

    emit(
      'cost-per-unit',
      mejorEscenario.costePorUnidadEur,
      mejorEscenario.id,
      mejorEscenario.costeTotalEur,
      mejorEscenario.unidades,
    )
  } catch (err) {
    error.value = err instanceof Error ? err.message : 'No se pudo calcular el coste'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="space-y-4 rounded-2xl border border-slate-200 bg-slate-50 p-5">
    <div>
      <h3 class="text-sm font-semibold text-slate-900">Calculadora logística (40' HC)</h3>
      <p class="mt-1 text-xs text-slate-600">
        Estima el coste de transporte por unidad según las medidas del embalaje.
      </p>
    </div>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <AppInput
        v-model="form.largo_cm"
        label="Largo (cm)"
        type="number"
        placeholder="30"
        required
      />
      <AppInput
        v-model="form.ancho_cm"
        label="Ancho (cm)"
        type="number"
        placeholder="20"
        required
      />
      <AppInput
        v-model="form.alto_cm"
        label="Alto (cm)"
        type="number"
        placeholder="15"
        required
      />
      <AppInput
        v-model="form.peso_kg"
        label="Peso (kg) — opcional"
        type="number"
        placeholder="0.5"
      />
    </div>

    <AppButton type="button" :loading="loading" @click="handleCalculate">
      Calcular coste logístico
    </AppButton>

    <p v-if="error" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
      {{ error }}
    </p>

    <div v-if="result" class="space-y-3">
      <p class="text-xs text-slate-500">
        Mejor orientación en contenedor:
        {{ result.mejorOrientacion.largo_cm }} × {{ result.mejorOrientacion.ancho_cm }} ×
        {{ result.mejorOrientacion.alto_cm }} cm
        ({{ result.unidadesTeoricas }} uds teóricas antes de eficiencia)
      </p>

      <p
        v-for="warning in result.warnings"
        :key="warning"
        class="rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800"
      >
        {{ warning }}
      </p>

      <div class="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table class="min-w-full text-left text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th class="px-4 py-3 font-semibold">Escenario</th>
              <th class="px-4 py-3 font-semibold">Unidades que caben</th>
              <th class="px-4 py-3 font-semibold">Coste logístico total</th>
              <th class="px-4 py-3 font-semibold">Coste por unidad</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="row in result.scenarios"
              :key="row.id"
              class="border-b border-slate-100 last:border-0"
            >
              <td class="px-4 py-3 font-medium text-slate-900">
                {{ row.label }}
                <span
                  v-if="row.limitedByWeight"
                  class="ml-1 text-xs font-normal text-amber-700"
                >
                  (peso)
                </span>
              </td>
              <td class="px-4 py-3 text-slate-700">{{ row.unidades.toLocaleString('es-ES') }}</td>
              <td class="px-4 py-3 text-slate-700">{{ formatEur(row.costeTotalEur) }}</td>
              <td class="px-4 py-3 font-semibold text-indigo-700">
                {{ formatEur(row.costePorUnidadEur) }}/ud
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p class="text-xs leading-relaxed text-slate-500">
        Estimación orientativa. El coste real depende de la cotización final del transitario y
        no incluye aranceles ni IVA de importación.
      </p>
    </div>
  </div>
</template>
