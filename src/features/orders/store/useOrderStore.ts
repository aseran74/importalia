import { defineStore } from 'pinia'
import { ref } from 'vue'
import { orderService } from '../../../services/order.service'
import { ApiError } from '../../../services/api.service'
import type {
  CreateOrderDTO,
  Order,
  UpdateOrderStatusDTO,
} from '../../../types/order.types'

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Ha ocurrido un error inesperado'
}

export const useOrderStore = defineStore('order', () => {
  const myOrders = ref<Order[]>([])
  const currentOrder = ref<Order | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  function syncOrderInList(order: Order): void {
    const index = myOrders.value.findIndex((item) => item.id === order.id)

    if (index === -1) {
      myOrders.value.unshift(order)
      return
    }

    myOrders.value[index] = order
  }

  async function fetchMyOrders(): Promise<void> {
    loading.value = true
    error.value = null

    try {
      myOrders.value = await orderService.getMyOrders()
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function fetchById(id: string): Promise<void> {
    loading.value = true
    error.value = null

    try {
      const order = await orderService.getById(id)
      currentOrder.value = order
      syncOrderInList(order)
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function joinCampaign(dto: CreateOrderDTO): Promise<Order> {
    loading.value = true
    error.value = null

    try {
      const order = await orderService.create(dto)
      syncOrderInList(order)
      currentOrder.value = order
      return order
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function cancelOrder(id: string): Promise<void> {
    loading.value = true
    error.value = null

    try {
      await orderService.cancel(id)

      if (currentOrder.value?.id === id) {
        currentOrder.value = {
          ...currentOrder.value,
          status: 'cancelled',
        }
      }

      const index = myOrders.value.findIndex((order) => order.id === id)
      if (index !== -1) {
        myOrders.value[index] = {
          ...myOrders.value[index],
          status: 'cancelled',
        }
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateOrderStatus(id: string, dto: UpdateOrderStatusDTO): Promise<void> {
    loading.value = true
    error.value = null

    try {
      const order = await orderService.updateStatus(id, dto)
      syncOrderInList(order)

      if (currentOrder.value?.id === id) {
        currentOrder.value = order
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  function clearCurrentOrder(): void {
    currentOrder.value = null
  }

  function clearError(): void {
    error.value = null
  }

  return {
    myOrders,
    currentOrder,
    loading,
    error,
    fetchMyOrders,
    fetchById,
    joinCampaign,
    cancelOrder,
    updateOrderStatus,
    clearCurrentOrder,
    clearError,
  }
})
