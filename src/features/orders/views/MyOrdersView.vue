<script setup lang="ts">
import { onMounted } from 'vue'
import { useOrderStore } from '@/features/orders/store/useOrderStore'
import { useCurrencyFormat } from '@/shared/composables/useCurrencyFormat'

const orderStore = useOrderStore()
const { formatEur } = useCurrencyFormat()

onMounted(() => {
  void orderStore.fetchMyOrders()
})
</script>

<template>
  <section class="space-y-6">
    <div>
      <h1 class="text-3xl font-bold text-slate-900">Mis pedidos</h1>
      <p class="mt-2 text-slate-600">Sigue el estado de tus compras conjuntas.</p>
    </div>

    <div v-if="orderStore.loading" class="space-y-3">
      <div v-for="index in 3" :key="index" class="h-24 animate-pulse rounded-2xl bg-slate-200" />
    </div>

    <div
      v-else-if="orderStore.error"
      class="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ orderStore.error }}
    </div>

    <div
      v-else-if="orderStore.myOrders.length === 0"
      class="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center"
    >
      <p class="text-lg font-semibold text-slate-900">No tienes pedidos todavía</p>
      <p class="mt-2 text-sm text-slate-600">Explora campañas abiertas y únete a una compra.</p>
    </div>

    <div v-else class="space-y-3">
      <article
        v-for="order in orderStore.myOrders"
        :key="order.id"
        class="rounded-2xl border border-slate-200 bg-white p-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="font-semibold text-slate-900">{{ order.quantity }} unidades</p>
            <p class="text-sm text-slate-500">Pedido #{{ order.id.slice(0, 8) }}</p>
          </div>
          <div class="text-right">
            <p class="font-semibold text-indigo-600">{{ formatEur(order.total) }}</p>
            <p class="text-sm capitalize text-slate-500">{{ order.status }}</p>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>
