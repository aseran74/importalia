import type { User } from './user.types'
import type { Supplier } from './supplier.types'
import type { Order } from './order.types'

export type CampaignStatus =
  | 'draft' // borrador, solo visible para organizador
  | 'open' // abierta, los buyers pueden unirse
  | 'funded' // mínimo alcanzado, pendiente de pago al proveedor
  | 'ordered' // pedido realizado al proveedor
  | 'shipped' // en tránsito desde China
  | 'in_customs' // en aduana española
  | 'distributing' // llegó a España, organizador distribuyendo
  | 'delivered' // todos los pedidos entregados
  | 'cancelled' // cancelada (sin mínimo o por el organizador)
  | 'disputed' // con incidencia abierta

export type CampaignCategory =
  | 'electronics'
  | 'clothing'
  | 'home'
  | 'beauty'
  | 'toys'
  | 'sports'
  | 'automotive'
  | 'tools'
  | 'food'
  | 'other'

export type DeliveryPort =
  | 'algeciras'
  | 'valencia'
  | 'barcelona'
  | 'bilbao'
  | 'cartagena'
  | 'las_palmas'

export interface Campaign {
  id: string
  title: string
  description: string
  images: string[]
  productUrl: string // link AliExpress / 1688 / Alibaba
  category: CampaignCategory

  // Precios
  unitPriceEur: number // precio por unidad en EUR (incluye gastos)
  unitPriceCny?: number // precio original en yuanes (referencia)
  transportTotalEur?: number
  costLogisticsEur?: number
  customsTotalEur?: number
  costIvaEur?: number
  costArancelesEur?: number
  certificationsRequired?: boolean
  certificationsTotalEur?: number
  costCertificacionesEur?: number
  deliveryPort?: DeliveryPort
  containerUnits?: number
  shippingIncluded: boolean
  customsDutyIncluded: boolean

  // Vendedor
  sellerRating?: number
  sellerComments?: string
  sellerRepurchasePct?: number
  ojeadorValidated?: boolean
  ojeadorName?: string
  ojeadorLocation?: string
  ojeadorRating?: number
  ojeadorComments?: string

  // Responsable ventas España
  spainSalesName?: string
  spainSalesPhone?: string
  spainSalesEmail?: string
  spainSalesWhatsapp?: string

  // Mínimos y estado
  minUnits: number
  maxUnits?: number // límite opcional
  currentUnits: number // suma de todas las orders activas

  // Tiempos
  deadline: Date // fecha límite para unirse
  estimatedDelivery?: Date // estimación de llegada a España

  // Estado
  status: CampaignStatus

  // Relaciones
  organizerId: string
  organizer?: User
  supplierId?: string
  supplier?: Supplier
  orders?: Order[]

  // Logística
  shippingMethod?: string
  trackingNumber?: string

  // Metadatos
  tags: string[]
  featured: boolean
  adminFinalized: boolean
  createdAt: Date
  updatedAt: Date
}

// DTOs para InsForge
export interface CreateCampaignDTO {
  title: string
  description: string
  productUrl: string
  category: CampaignCategory
  unitPriceEur: number
  unitPriceCny?: number
  transportTotalEur?: number
  costLogisticsEur?: number
  customsTotalEur?: number
  costIvaEur?: number
  costArancelesEur?: number
  certificationsRequired?: boolean
  certificationsTotalEur?: number
  costCertificacionesEur?: number
  deliveryPort?: DeliveryPort
  containerUnits?: number
  minUnits: number
  maxUnits?: number
  deadline: string // ISO string
  estimatedDelivery?: string
  shippingIncluded: boolean
  customsDutyIncluded: boolean
  sellerRating?: number
  sellerComments?: string
  sellerRepurchasePct?: number
  ojeadorValidated?: boolean
  ojeadorName?: string
  ojeadorLocation?: string
  ojeadorRating?: number
  ojeadorComments?: string
  spainSalesName?: string
  spainSalesPhone?: string
  spainSalesEmail?: string
  spainSalesWhatsapp?: string
  supplierId?: string
  tags?: string[]
  status?: 'draft' | 'open'
}

export interface UpdateCampaignDTO extends Partial<CreateCampaignDTO> {
  status?: CampaignStatus
  trackingNumber?: string
  estimatedDelivery?: string
  images?: string[]
  adminFinalized?: boolean
}

export interface CampaignFilters {
  status?: CampaignStatus
  category?: CampaignCategory
  featured?: boolean
  adminFinalized?: boolean
  organizerId?: string
  search?: string
  page?: number
  limit?: number
  sortBy?: 'deadline' | 'createdAt' | 'unitPriceEur' | 'currentUnits'
  sortOrder?: 'asc' | 'desc'
}
