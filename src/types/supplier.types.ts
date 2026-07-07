export type SupplierPlatform = 'aliexpress' | '1688' | 'alibaba' | 'temu' | 'direct'

export interface ShippingMethod {
  id: string
  name: string // "ePacket", "DHL Express", "Sea Freight"
  estimatedDays: number
  pricePerKg: number // en EUR
  trackingAvailable: boolean
}

export interface Supplier {
  id: string
  name: string
  platform: SupplierPlatform
  country: 'CN' | 'TW' | 'HK'
  contactInfo: {
    wechat?: string
    whatsapp?: string
    email?: string
    alibabaUrl?: string
  }
  minOrderValue: number // en EUR
  avgShippingDays: number // días de China a España
  shippingMethods: ShippingMethod[]
  rating?: number
  verifiedBy?: string // admin userId que lo verificó
  createdAt: Date
}
