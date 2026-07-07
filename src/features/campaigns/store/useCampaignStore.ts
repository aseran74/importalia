import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { campaignService } from '../../../services/campaign.service'
import { ApiError } from '../../../services/api.service'
import type { PaginationState } from '../../../types/api.types'
import type {
  Campaign,
  CampaignCategory,
  CampaignFilters,
  CampaignStatus,
  CreateCampaignDTO,
  UpdateCampaignDTO,
} from '../../../types/campaign.types'

const DEFAULT_PAGINATION: PaginationState = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
}

function getErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.message
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Ha ocurrido un error inesperado'
}

export const useCampaignStore = defineStore('campaign', () => {
  const campaigns = ref<Campaign[]>([])
  const currentCampaign = ref<Campaign | null>(null)
  const filters = ref<CampaignFilters>({})
  const pagination = ref<PaginationState>({ ...DEFAULT_PAGINATION })
  const loading = ref(false)
  const error = ref<string | null>(null)

  const openCampaigns = computed(() =>
    campaigns.value.filter((campaign) => campaign.status === 'open'),
  )

  const fundedCampaigns = computed(() =>
    campaigns.value.filter((campaign) => campaign.status === 'funded'),
  )

  const campaignsByCategory = computed(
    () => (category: CampaignCategory) =>
      campaigns.value.filter((campaign) => campaign.category === category),
  )

  function syncCampaignInList(campaign: Campaign): void {
    const index = campaigns.value.findIndex((item) => item.id === campaign.id)

    if (index === -1) {
      campaigns.value.unshift(campaign)
      return
    }

    campaigns.value[index] = campaign
  }

  async function fetchCampaigns(newFilters?: CampaignFilters): Promise<void> {
    loading.value = true
    error.value = null

    if (newFilters) {
      filters.value = { ...filters.value, ...newFilters }
    }

    try {
      const response = await campaignService.getAll(filters.value)

      campaigns.value = response.data
      pagination.value = {
        page: response.page,
        limit: response.limit,
        total: response.total,
        totalPages: response.totalPages,
      }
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
      const campaign = await campaignService.getById(id)
      currentCampaign.value = campaign
      syncCampaignInList(campaign)
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function create(dto: CreateCampaignDTO): Promise<Campaign> {
    loading.value = true
    error.value = null

    try {
      const campaign = await campaignService.create(dto)
      syncCampaignInList(campaign)
      currentCampaign.value = campaign
      return campaign
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function update(id: string, dto: UpdateCampaignDTO): Promise<void> {
    loading.value = true
    error.value = null

    try {
      const campaign = await campaignService.update(id, dto)
      syncCampaignInList(campaign)

      if (currentCampaign.value?.id === id) {
        currentCampaign.value = campaign
      }
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function updateStatus(id: string, status: CampaignStatus): Promise<void> {
    await update(id, { status })
  }

  async function cancel(id: string): Promise<void> {
    await updateStatus(id, 'cancelled')
  }

  function setFilters(newFilters: CampaignFilters): void {
    filters.value = { ...filters.value, ...newFilters }
  }

  function clearCurrentCampaign(): void {
    currentCampaign.value = null
  }

  function clearError(): void {
    error.value = null
  }

  return {
    campaigns,
    currentCampaign,
    filters,
    pagination,
    loading,
    error,
    openCampaigns,
    fundedCampaigns,
    campaignsByCategory,
    fetchCampaigns,
    fetchById,
    create,
    update,
    updateStatus,
    cancel,
    setFilters,
    clearCurrentCampaign,
    clearError,
  }
})
