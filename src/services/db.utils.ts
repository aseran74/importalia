import type { Campaign, CampaignCategory, CampaignStatus, DeliveryPort } from '../types/campaign.types'
import type { CreateCampaignDTO, UpdateCampaignDTO } from '../types/campaign.types'
import type { CreateOrderDTO, Order, OrderStatus, PaymentStatus, UpdateOrderStatusDTO } from '../types/order.types'
import type { User, UserRole } from '../types/user.types'

type CampaignRow = {
  id: string
  title: string
  description: string
  images: string[]
  product_url: string
  category: CampaignCategory
  unit_price_eur: number
  unit_price_cny: number | null
  transport_total_eur: number | null
  cost_logistics_eur: number | null
  customs_total_eur: number | null
  cost_iva_eur: number | null
  cost_aranceles_eur: number | null
  certifications_required: boolean | null
  certifications_total_eur: number | null
  cost_certificaciones_eur: number | null
  delivery_port: DeliveryPort | null
  container_units: number | null
  seller_rating: number | null
  seller_comments: string | null
  seller_repurchase_pct: number | null
  ojeador_validated: boolean
  ojeador_name: string | null
  ojeador_location: string | null
  ojeador_rating: number | null
  ojeador_comments: string | null
  spain_sales_name: string | null
  spain_sales_phone: string | null
  spain_sales_email: string | null
  spain_sales_whatsapp: string | null
  shipping_included: boolean
  customs_duty_included: boolean
  min_units: number
  max_units: number | null
  current_units: number
  deadline: string
  estimated_delivery: string | null
  status: CampaignStatus
  organizer_id: string
  supplier_id: string | null
  shipping_method: string | null
  tracking_number: string | null
  tags: string[]
  featured: boolean
  created_at: string
  updated_at: string
  admin_finalized: boolean
}

type OrderRow = {
  id: string
  campaign_id: string
  user_id: string
  quantity: number
  unit_price: number
  subtotal: number
  shipping_fee: number
  total: number
  status: OrderStatus
  payment_status: PaymentStatus
  payment_method: string | null
  payment_date: string | null
  shipping_address_id: string
  tracking_number: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

type ProfileRow = {
  id: string
  name: string
  phone: string | null
  avatar: string | null
  roles: UserRole[]
  rating: number | null
  total_orders: number
  created_at: string
  updated_at: string
}

export function mapCampaign(row: CampaignRow): Campaign {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    images: row.images ?? [],
    productUrl: row.product_url,
    category: row.category,
    unitPriceEur: Number(row.unit_price_eur),
    unitPriceCny: row.unit_price_cny != null ? Number(row.unit_price_cny) : undefined,
    transportTotalEur:
      row.transport_total_eur != null ? Number(row.transport_total_eur) : undefined,
    costLogisticsEur:
      row.cost_logistics_eur != null ? Number(row.cost_logistics_eur) : undefined,
    customsTotalEur:
      row.customs_total_eur != null ? Number(row.customs_total_eur) : undefined,
    costIvaEur: row.cost_iva_eur != null ? Number(row.cost_iva_eur) : undefined,
    costArancelesEur:
      row.cost_aranceles_eur != null ? Number(row.cost_aranceles_eur) : undefined,
    certificationsRequired: row.certifications_required ?? false,
    certificationsTotalEur:
      row.certifications_total_eur != null ? Number(row.certifications_total_eur) : undefined,
    costCertificacionesEur:
      row.cost_certificaciones_eur != null
        ? Number(row.cost_certificaciones_eur)
        : undefined,
    deliveryPort: row.delivery_port ?? undefined,
    containerUnits: row.container_units ?? undefined,
    sellerRating: row.seller_rating != null ? Number(row.seller_rating) : undefined,
    sellerComments: row.seller_comments?.trim() || undefined,
    sellerRepurchasePct:
      row.seller_repurchase_pct != null ? Number(row.seller_repurchase_pct) : undefined,
    ojeadorValidated: row.ojeador_validated,
    ojeadorName: row.ojeador_name?.trim() || undefined,
    ojeadorLocation: row.ojeador_location?.trim() || undefined,
    ojeadorRating: row.ojeador_rating != null ? Number(row.ojeador_rating) : undefined,
    ojeadorComments: row.ojeador_comments?.trim() || undefined,
    spainSalesName: row.spain_sales_name?.trim() || undefined,
    spainSalesPhone: row.spain_sales_phone?.trim() || undefined,
    spainSalesEmail: row.spain_sales_email?.trim() || undefined,
    spainSalesWhatsapp: row.spain_sales_whatsapp?.trim() || undefined,
    shippingIncluded: row.shipping_included,
    customsDutyIncluded: row.customs_duty_included,
    minUnits: row.min_units,
    maxUnits: row.max_units ?? undefined,
    currentUnits: row.current_units,
    deadline: new Date(row.deadline),
    estimatedDelivery: row.estimated_delivery
      ? new Date(row.estimated_delivery)
      : undefined,
    status: row.status,
    organizerId: row.organizer_id,
    supplierId: row.supplier_id ?? undefined,
    shippingMethod: row.shipping_method ?? undefined,
    trackingNumber: row.tracking_number ?? undefined,
    tags: row.tags ?? [],
    featured: row.featured,
    adminFinalized: row.admin_finalized,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    campaignId: row.campaign_id,
    userId: row.user_id,
    quantity: row.quantity,
    unitPrice: Number(row.unit_price),
    subtotal: Number(row.subtotal),
    shippingFee: Number(row.shipping_fee),
    total: Number(row.total),
    status: row.status,
    paymentStatus: row.payment_status,
    paymentMethod: row.payment_method ?? undefined,
    paymentDate: row.payment_date ? new Date(row.payment_date) : undefined,
    shippingAddressId: row.shipping_address_id,
    trackingNumber: row.tracking_number ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export function mapProfile(row: ProfileRow, email: string): User {
  return {
    id: row.id,
    email,
    name: row.name,
    phone: row.phone ?? undefined,
    avatar: row.avatar ?? undefined,
    roles: row.roles,
    rating: row.rating != null ? Number(row.rating) : undefined,
    totalOrders: row.total_orders,
    addresses: [],
    createdAt: new Date(row.created_at),
    updatedAt: new Date(row.updated_at),
  }
}

export function toCampaignInsert(
  dto: CreateCampaignDTO,
  organizerId: string,
): Record<string, unknown> {
  return {
    title: dto.title,
    description: dto.description,
    product_url: dto.productUrl,
    category: dto.category,
    unit_price_eur: dto.unitPriceEur,
    unit_price_cny: dto.unitPriceCny ?? null,
    transport_total_eur: dto.transportTotalEur ?? null,
    cost_logistics_eur: dto.costLogisticsEur ?? null,
    customs_total_eur: dto.customsTotalEur ?? null,
    cost_iva_eur: dto.costIvaEur ?? 0,
    cost_aranceles_eur: dto.costArancelesEur ?? 0,
    certifications_required: dto.certificationsRequired ?? false,
    certifications_total_eur: dto.certificationsTotalEur ?? 0,
    cost_certificaciones_eur: dto.costCertificacionesEur ?? 0,
    delivery_port: dto.deliveryPort ?? null,
    container_units: dto.containerUnits ?? null,
    seller_rating: dto.sellerRating ?? null,
    seller_comments: dto.sellerComments?.trim() ?? '',
    seller_repurchase_pct: dto.sellerRepurchasePct ?? null,
    ojeador_validated: dto.ojeadorValidated ?? false,
    ojeador_name: dto.ojeadorName?.trim() ?? '',
    ojeador_location: dto.ojeadorLocation?.trim() ?? '',
    ojeador_rating: dto.ojeadorRating ?? null,
    ojeador_comments: dto.ojeadorComments?.trim() ?? '',
    spain_sales_name: dto.spainSalesName?.trim() ?? '',
    spain_sales_phone: dto.spainSalesPhone?.trim() ?? '',
    spain_sales_email: dto.spainSalesEmail?.trim() ?? '',
    spain_sales_whatsapp: dto.spainSalesWhatsapp?.trim() ?? '',
    min_units: dto.minUnits,
    max_units: dto.maxUnits ?? null,
    deadline: dto.deadline,
    estimated_delivery: dto.estimatedDelivery ?? null,
    shipping_included: dto.shippingIncluded,
    customs_duty_included: dto.customsDutyIncluded,
    supplier_id: dto.supplierId ?? null,
    tags: dto.tags ?? [],
    organizer_id: organizerId,
    status: dto.status ?? 'open',
  }
}

export function toCampaignUpdate(dto: UpdateCampaignDTO): Record<string, unknown> {
  const payload: Record<string, unknown> = {}

  if (dto.title !== undefined) payload.title = dto.title
  if (dto.description !== undefined) payload.description = dto.description
  if (dto.productUrl !== undefined) payload.product_url = dto.productUrl
  if (dto.category !== undefined) payload.category = dto.category
  if (dto.unitPriceEur !== undefined) payload.unit_price_eur = dto.unitPriceEur
  if (dto.unitPriceCny !== undefined) payload.unit_price_cny = dto.unitPriceCny
  if (dto.transportTotalEur !== undefined) payload.transport_total_eur = dto.transportTotalEur
  if (dto.costLogisticsEur !== undefined) {
    payload.cost_logistics_eur = dto.costLogisticsEur
  }
  if (dto.customsTotalEur !== undefined) payload.customs_total_eur = dto.customsTotalEur
  if (dto.costIvaEur !== undefined) payload.cost_iva_eur = dto.costIvaEur
  if (dto.costArancelesEur !== undefined) payload.cost_aranceles_eur = dto.costArancelesEur
  if (dto.certificationsRequired !== undefined) {
    payload.certifications_required = dto.certificationsRequired
  }
  if (dto.certificationsTotalEur !== undefined) {
    payload.certifications_total_eur = dto.certificationsTotalEur
  }
  if (dto.costCertificacionesEur !== undefined) {
    payload.cost_certificaciones_eur = dto.costCertificacionesEur
  }
  if (dto.deliveryPort !== undefined) payload.delivery_port = dto.deliveryPort
  if (dto.containerUnits !== undefined) payload.container_units = dto.containerUnits
  if (dto.sellerRating !== undefined) payload.seller_rating = dto.sellerRating
  if (dto.sellerComments !== undefined) payload.seller_comments = dto.sellerComments
  if (dto.sellerRepurchasePct !== undefined) {
    payload.seller_repurchase_pct = dto.sellerRepurchasePct
  }
  if (dto.ojeadorValidated !== undefined) payload.ojeador_validated = dto.ojeadorValidated
  if (dto.ojeadorName !== undefined) payload.ojeador_name = dto.ojeadorName
  if (dto.ojeadorLocation !== undefined) payload.ojeador_location = dto.ojeadorLocation
  if (dto.ojeadorRating !== undefined) payload.ojeador_rating = dto.ojeadorRating
  if (dto.ojeadorComments !== undefined) payload.ojeador_comments = dto.ojeadorComments
  if (dto.spainSalesName !== undefined) payload.spain_sales_name = dto.spainSalesName
  if (dto.spainSalesPhone !== undefined) payload.spain_sales_phone = dto.spainSalesPhone
  if (dto.spainSalesEmail !== undefined) payload.spain_sales_email = dto.spainSalesEmail
  if (dto.spainSalesWhatsapp !== undefined) payload.spain_sales_whatsapp = dto.spainSalesWhatsapp
  if (dto.minUnits !== undefined) payload.min_units = dto.minUnits
  if (dto.maxUnits !== undefined) payload.max_units = dto.maxUnits
  if (dto.deadline !== undefined) payload.deadline = dto.deadline
  if (dto.shippingIncluded !== undefined) payload.shipping_included = dto.shippingIncluded
  if (dto.customsDutyIncluded !== undefined) {
    payload.customs_duty_included = dto.customsDutyIncluded
  }
  if (dto.supplierId !== undefined) payload.supplier_id = dto.supplierId
  if (dto.tags !== undefined) payload.tags = dto.tags
  if (dto.status !== undefined) payload.status = dto.status
  if (dto.trackingNumber !== undefined) payload.tracking_number = dto.trackingNumber
  if (dto.estimatedDelivery !== undefined) {
    payload.estimated_delivery = dto.estimatedDelivery
  }
  if (dto.images !== undefined) payload.images = dto.images
  if (dto.adminFinalized !== undefined) payload.admin_finalized = dto.adminFinalized

  return payload
}

export function toOrderInsert(
  dto: CreateOrderDTO,
  userId: string,
): Record<string, unknown> {
  return {
    campaign_id: dto.campaignId,
    user_id: userId,
    quantity: dto.quantity,
    shipping_address_id: dto.shippingAddressId,
    notes: dto.notes ?? null,
  }
}

export function toOrderStatusUpdate(dto: UpdateOrderStatusDTO): Record<string, unknown> {
  const payload: Record<string, unknown> = { status: dto.status }

  if (dto.paymentStatus !== undefined) payload.payment_status = dto.paymentStatus
  if (dto.trackingNumber !== undefined) payload.tracking_number = dto.trackingNumber

  return payload
}

export function assertNoError<T>(
  result: { data: T | null; error: { message?: string } | null },
  fallback = 'Error de base de datos',
): T {
  if (result.error) {
    throw new Error(result.error.message ?? fallback)
  }

  if (result.data == null) {
    throw new Error(fallback)
  }

  return result.data
}
