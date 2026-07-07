<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppButton from '@/shared/components/AppButton.vue'
import AppInput from '@/shared/components/AppInput.vue'

const authStore = useAuthStore()
const router = useRouter()

const otp = ref('')
const formError = ref<string | null>(null)

async function handleSubmit(): Promise<void> {
  formError.value = null
  authStore.clearError()

  try {
    await authStore.verifyEmail(otp.value.trim())
    await router.push('/campaigns')
  } catch (error) {
    formError.value = authStore.error
    if (!formError.value && error instanceof Error) {
      formError.value = error.message
    }
  }
}
</script>

<template>
  <div class="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center py-8">
    <div class="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <div class="mb-8 space-y-2 text-center">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
          Verificación
        </p>
        <h1 class="text-2xl font-bold text-slate-900">Confirma tu email</h1>
        <p class="text-sm text-slate-600">
          Hemos enviado un código de 6 dígitos a
          <span class="font-medium text-slate-900">{{ authStore.pendingEmail }}</span>.
        </p>
      </div>

      <form class="space-y-4" @submit.prevent="handleSubmit">
        <AppInput
          v-model="otp"
          label="Código de verificación"
          inputmode="numeric"
          autocomplete="one-time-code"
          placeholder="123456"
          required
        />

        <p v-if="formError" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
          {{ formError }}
        </p>

        <AppButton type="submit" class="w-full" :loading="authStore.loading">
          Verificar y continuar
        </AppButton>
      </form>
    </div>
  </div>
</template>
