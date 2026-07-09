import { insforge } from './insforge.client'
import {
  assertNoError,
  mapCampaign,
  toCampaignInsert,
  toCampaignUpdate,
} from './db.utils'
import type { PaginatedResponse } from '../types/api.types'
import type {
  Campaign,
  CampaignFilters,
  CreateCampaignDTO,
  UpdateCampaignDTO,
} from '../types/campaign.types'

const CAMPAIGN_BUCKET = 'campaign-images'

async function requireUserId(): Promise<string> {
  const { data, error } = await insforge.auth.getCurrentUser()

  if (error || !data.user) {
    throw new Error('Debes iniciar sesión para continuar')
  }

  return data.user.id
}

export const campaignService = {
  async getAll(filters: CampaignFilters = {}): Promise<PaginatedResponse<Campaign>> {
    const page = filters.page ?? 1
    const limit = filters.limit ?? 20
    const from = (page - 1) * limit
    const to = from + limit - 1

    let query = insforge.database.from('campaigns').select('*', { count: 'exact' })

    if (filters.status) query = query.eq('status', filters.status)
    if (filters.category) query = query.eq('category', filters.category)
    if (filters.featured !== undefined) query = query.eq('featured', filters.featured)
    if (filters.adminFinalized !== undefined) {
      query = query.eq('admin_finalized', filters.adminFinalized)
    }
    if (filters.organizerId) query = query.eq('organizer_id', filters.organizerId)
    if (filters.search) {
      query = query.ilike('title', `%${filters.search}%`)
    }

    const sortColumnMap = {
      deadline: 'deadline',
      createdAt: 'created_at',
      unitPriceEur: 'unit_price_eur',
      currentUnits: 'current_units',
    } as const

    const sortBy = filters.sortBy ?? 'createdAt'
    const ascending = filters.sortOrder === 'asc'

    query = query
      .order(sortColumnMap[sortBy], { ascending })
      .range(from, to)

    const { data, error, count } = await query

    if (error) {
      throw new Error(error.message ?? 'No se pudieron cargar las campañas')
    }

    const total = count ?? data?.length ?? 0

    return {
      data: (data ?? []).map(mapCampaign),
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    }
  },

  async getById(id: string): Promise<Campaign> {
    const { data, error } = await insforge.database
      .from('campaigns')
      .select('*')
      .eq('id', id)
      .single()

    return mapCampaign(assertNoError({ data, error }, 'Campaña no encontrada'))
  },

  async create(dto: CreateCampaignDTO): Promise<Campaign> {
    const organizerId = await requireUserId()

    const { data, error } = await insforge.database
      .from('campaigns')
      .insert([toCampaignInsert(dto, organizerId)])
      .select('*')
      .single()

    return mapCampaign(assertNoError({ data, error }, 'No se pudo crear la campaña'))
  },

  async update(id: string, dto: UpdateCampaignDTO): Promise<Campaign> {
    const payload = toCampaignUpdate(dto)

    if (Object.keys(payload).length === 0) {
      return this.getById(id)
    }

    const { data, error } = await insforge.database
      .from('campaigns')
      .update(payload)
      .eq('id', id)
      .select('*')
      .single()

    return mapCampaign(assertNoError({ data, error }, 'No se pudo actualizar la campaña'))
  },

  async delete(id: string): Promise<void> {
    const { error } = await insforge.database.from('campaigns').delete().eq('id', id)

    if (error) {
      throw new Error(error.message ?? 'No se pudo eliminar la campaña')
    }
  },

  async uploadImage(campaignId: string, file: File): Promise<string> {
    const { data: uploadData, error: uploadError } = await insforge.storage
      .from(CAMPAIGN_BUCKET)
      .uploadAuto(file)

    if (uploadError || !uploadData) {
      throw new Error(uploadError?.message ?? 'No se pudo subir la imagen')
    }

    const campaign = await this.getById(campaignId)
    const images = [...campaign.images, uploadData.url]

    await this.update(campaignId, { images })

    return uploadData.url
  },
}
