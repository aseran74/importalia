<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'

const authStore = useAuthStore()
const router = useRouter()
const errorMessage = ref<string | null>(null)

onMounted(async () => {
  try {
    const redirect = await authStore.completeOAuthSession()
    await router.replace(redirect)
  } catch (error) {
    errorMessage.value =
      error instanceof Error ? error.message : 'Error al iniciar sesión con Google'
  }
})
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-slate-50 px-4">
    <div class="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <template v-if="errorMessage">
        <p class="text-sm font-semibold text-red-700">{{ errorMessage }}</p>
        <RouterLink
          to="/login"
          class="mt-4 inline-block text-sm font-semibold text-indigo-600 hover:text-indigo-700"
        >
          Volver al login
        </RouterLink>
      </template>
      <template v-else>
        <div class="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-indigo-200 border-t-indigo-600" />
        <p class="text-sm text-slate-600">Completando inicio de sesión con Google...</p>
      </template>
    </div>
  </div>
</template>
