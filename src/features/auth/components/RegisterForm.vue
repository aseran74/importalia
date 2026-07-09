<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppInput from '@/shared/components/AppInput.vue'
import GoogleAuthButton from '@/features/auth/components/GoogleAuthButton.vue'

const emit = defineEmits<{
  'needs-verification': []
}>()

const authStore = useAuthStore()
const router = useRouter()

const name = ref('')
const email = ref('')
const password = ref('')
const formError = ref<string | null>(null)

async function handleSubmit(): Promise<void> {
  formError.value = null
  authStore.clearError()

  if (password.value.length < 6) {
    formError.value = 'La contraseña debe tener al menos 6 caracteres'
    return
  }

  try {
    const needsVerification = await authStore.register({
      name: name.value.trim(),
      email: email.value.trim(),
      password: password.value,
    })

    if (needsVerification) {
      emit('needs-verification')
      await router.push('/verify-email')
      return
    }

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
  <form class="space-y-5" @submit.prevent="handleSubmit">
    <AppInput
      v-model="name"
      label="Nombre"
      autocomplete="name"
      placeholder="Tu nombre"
      required
    />

    <AppInput
      v-model="email"
      label="Email"
      type="email"
      autocomplete="email"
      placeholder="tu@email.com"
      required
    />

    <AppInput
      v-model="password"
      label="Contraseña"
      type="password"
      autocomplete="new-password"
      placeholder="Mínimo 6 caracteres"
      required
    />

    <p v-if="formError" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
      {{ formError }}
    </p>

    <button
      type="submit"
      class="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="authStore.loading"
    >
      {{ authStore.loading ? 'Creando cuenta…' : 'Crear cuenta' }}
    </button>

    <div class="flex items-center gap-3">
      <div class="h-px flex-1 bg-slate-200" />
      <span class="text-xs font-medium uppercase tracking-wide text-slate-400">o</span>
      <div class="h-px flex-1 bg-slate-200" />
    </div>

    <GoogleAuthButton label="Registrarse con Google" />
  </form>
</template>
