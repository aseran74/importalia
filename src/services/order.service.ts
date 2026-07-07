import { insforge } from './insforge.client'
import {
  assertNoError,
  mapOrder,
  toOrderInsert,
  toOrderStatusUpdate,
} from './db.utils'
import type {
  CreateOrderDTO,
  Order,
  UpdateOrderStatusDTO,
} from '../types/order.types'

async function requireUserId(): Promise<string> {
  const { data, error } = await insforge.auth.getCurrentUser()

  if (error || !data.user) {
    throw new Error('Debes iniciar sesión para continuar')
  }

  return data.user.id
}

export const orderService = {
  async getMyOrders(): Promise<Order[]> {
    const userId = await requireUserId()

    const { data, error } = await insforge.database
      .from('orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(error.message ?? 'No se pudieron cargar tus pedidos')
    }

    return (data ?? []).map(mapOrder)
  },

  async getById(id: string): Promise<Order> {
    const { data, error } = await insforge.database
      .from('orders')
      .select('*')
      .eq('id', id)
      .single()

    return mapOrder(assertNoError({ data, error }, 'Pedido no encontrado'))
  },

  async create(dto: CreateOrderDTO): Promise<Order> {
    const userId = await requireUserId()

    const { data, error } = await insforge.database
      .from('orders')
      .insert([toOrderInsert(dto, userId)])
      .select('*')
      .single()

    return mapOrder(assertNoError({ data, error }, 'No se pudo crear el pedido'))
  },

  async cancel(id: string): Promise<void> {
    const { error } = await insforge.database
      .from('orders')
      .update({ status: 'cancelled' })
      .eq('id', id)

    if (error) {
      throw new Error(error.message ?? 'No se pudo cancelar el pedido')
    }
  },

  async updateStatus(id: string, dto: UpdateOrderStatusDTO): Promise<Order> {
    const { data, error } = await insforge.database
      .from('orders')
      .update(toOrderStatusUpdate(dto))
      .eq('id', id)
      .select('*')
      .single()

    return mapOrder(assertNoError({ data, error }, 'No se pudo actualizar el pedido'))
  },

  async getByCampaign(campaignId: string): Promise<Order[]> {
    const { data, error } = await insforge.database
      .from('orders')
      .select('*')
      .eq('campaign_id', campaignId)
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(error.message ?? 'No se pudieron cargar los pedidos de la campaña')
    }

    return (data ?? []).map(mapOrder)
  },
}
