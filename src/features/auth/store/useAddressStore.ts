import { defineStore } from 'pinia'
import { ref } from 'vue'
import { addressService } from '@/services/address.service'
import type { CreateAddressDTO } from '@/services/address.service'
import type { Address } from '@/types/user.types'

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }

  return 'Ha ocurrido un error inesperado'
}

export const useAddressStore = defineStore('address', () => {
  const addresses = ref<Address[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  const loaded = ref(false)

  async function fetchMine(force = false): Promise<void> {
    if (loaded.value && !force) {
      return
    }

    loading.value = true
    error.value = null

    try {
      addresses.value = await addressService.getMine()
      loaded.value = true
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function create(dto: CreateAddressDTO): Promise<Address> {
    loading.value = true
    error.value = null

    try {
      const address = await addressService.create(dto)
      addresses.value = [address, ...addresses.value]
      return address
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function remove(id: string): Promise<void> {
    await addressService.remove(id)
    addresses.value = addresses.value.filter((address) => address.id !== id)
  }

  function clearError(): void {
    error.value = null
  }

  return {
    addresses,
    loading,
    error,
    loaded,
    fetchMine,
    create,
    remove,
    clearError,
  }
})
