import { insforge } from './insforge.client'
import { assertNoError } from './db.utils'
import type { Address } from '../types/user.types'

type AddressRow = {
  id: string
  user_id: string
  label: string
  street: string
  city: string
  postal_code: string
  province: string
  country: string
  is_default: boolean
  created_at: string
  updated_at: string
}

export interface CreateAddressDTO {
  label: string
  street: string
  city: string
  postalCode: string
  province: string
  country?: string
  isDefault?: boolean
}

function mapAddress(row: AddressRow): Address {
  return {
    id: row.id,
    label: row.label,
    street: row.street,
    city: row.city,
    postalCode: row.postal_code,
    province: row.province,
    country: row.country,
    isDefault: row.is_default,
  }
}

async function requireUserId(): Promise<string> {
  const { data, error } = await insforge.auth.getCurrentUser()

  if (error || !data.user) {
    throw new Error('Debes iniciar sesión para continuar')
  }

  return data.user.id
}

export const addressService = {
  async getMine(): Promise<Address[]> {
    const userId = await requireUserId()

    const { data, error } = await insforge.database
      .from('addresses')
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false })

    if (error) {
      throw new Error(error.message ?? 'No se pudieron cargar tus direcciones')
    }

    return (data ?? []).map(mapAddress)
  },

  async create(dto: CreateAddressDTO): Promise<Address> {
    const userId = await requireUserId()

    const { data, error } = await insforge.database
      .from('addresses')
      .insert([
        {
          user_id: userId,
          label: dto.label,
          street: dto.street,
          city: dto.city,
          postal_code: dto.postalCode,
          province: dto.province,
          country: dto.country ?? 'ES',
          is_default: dto.isDefault ?? false,
        },
      ])
      .select('*')
      .single()

    return mapAddress(assertNoError({ data, error }, 'No se pudo crear la dirección'))
  },

  async remove(id: string): Promise<void> {
    const { error } = await insforge.database.from('addresses').delete().eq('id', id)

    if (error) {
      throw new Error(error.message ?? 'No se pudo eliminar la dirección')
    }
  },
}
