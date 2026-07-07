import type { Address, User } from './user.types'
import type { Campaign } from './campaign.types'

export type OrderStatus =
  | 'pending' // se unió pero campaña aún no funded
  | 'confirmed' // campaña funded, pedido confirmado
  | 'paid' // el buyer ha pagado al organizador
  | 'shipped' // en camino al buyer
  | 'delivered' // entregado
  | 'cancelled'
  | 'refunded'

export type PaymentStatus = 'unpaid' | 'pending' | 'paid' | 'refunded'

export interface Order {
  id: string
  campaignId: string
  campaign?: Campaign
  userId: string
  user?: User

  quantity: number
  unitPrice: number // precio fijado al momento de unirse
  subtotal: number // quantity * unitPrice
  shippingFee: number // si aplica envío individual
  total: number

  status: OrderStatus

  paymentStatus: PaymentStatus
  paymentMethod?: string
  paymentDate?: Date

  shippingAddressId: string
  shippingAddress?: Address
  trackingNumber?: string // puede ser el de la campaña o individual

  notes?: string // notas del comprador al organizador

  createdAt: Date
  updatedAt: Date
}

// DTOs para InsForge
export interface CreateOrderDTO {
  campaignId: string
  quantity: number
  shippingAddressId: string
  notes?: string
}

export interface UpdateOrderStatusDTO {
  status: OrderStatus
  paymentStatus?: PaymentStatus
  trackingNumber?: string
}
