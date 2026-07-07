export type UserRole = 'buyer' | 'organizer' | 'admin'

export interface Address {
  id: string
  label: string // "Casa", "Trabajo"
  street: string
  city: string
  postalCode: string
  province: string
  country: string // default: 'ES'
  isDefault: boolean
}

export interface User {
  id: string
  email: string
  name: string
  phone?: string
  avatar?: string
  roles: UserRole[]
  addresses: Address[]
  rating?: number // valoración como organizador (0-5)
  totalOrders: number
  createdAt: Date
  updatedAt: Date
}
