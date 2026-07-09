<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppInput from '@/shared/components/AppInput.vue'
import GoogleAuthButton from '@/features/auth/components/GoogleAuthButton.vue'

const REMEMBER_EMAIL_KEY = 'importalia_remember_email'

const emit = defineEmits<{
  success: []
}>()

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const rememberMe = ref(false)
const showPassword = ref(false)
const formError = ref<string | null>(null)

onMounted(() => {
  const savedEmail = localStorage.getItem(REMEMBER_EMAIL_KEY)
  if (savedEmail) {
    email.value = savedEmail
    rememberMe.value = true
  }
})

function togglePasswordVisibility(): void {
  showPassword.value = !showPassword.value
}

async function handleSubmit(): Promise<void> {
  formError.value = null
  authStore.clearError()

  try {
    await authStore.login(email.value.trim(), password.value)

    if (rememberMe.value) {
      localStorage.setItem(REMEMBER_EMAIL_KEY, email.value.trim())
    } else {
      localStorage.removeItem(REMEMBER_EMAIL_KEY)
    }

    emit('success')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/campaigns'
    await router.push(redirect)
  } catch (error) {
    formError.value = authStore.error
    if (!formError.value && error instanceof Error) {
      formError.value = error.message
    }
  }
}
</script>

<template>
  <form class="space-y-3.5" @submit.prevent="handleSubmit">
    <AppInput
      v-model="email"
      label="Email"
      type="email"
      autocomplete="email"
      placeholder="tu@email.com"
      required
    />

    <div class="space-y-1.5">
      <label class="block text-sm font-medium text-slate-700" for="login-password">
        Contraseña
      </label>
      <div class="relative">
        <input
          id="login-password"
          v-model="password"
          :type="showPassword ? 'text' : 'password'"
          autocomplete="current-password"
          placeholder="••••••••"
          required
          class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 pr-11 text-sm transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        <button
          type="button"
          class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-600"
          :aria-label="showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'"
          @click="togglePasswordVisibility"
        >
          <svg
            v-if="showPassword"
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M3.98 8.223A10.477 10.477 0 0 0 2.25 12c1.73 4.39 6 7.5 11 7.5 1.87 0 3.63-.42 5.18-1.17M6.228 6.228A10.45 10.45 0 0 1 12 4.5c5 0 9.27 3.11 11 7.5a10.523 10.523 0 0 1-4.293 5.774M6.228 6.228 3 3m3.228 3.228 3.65 3.65m7.894 7.894L21 21m-3.228-3.228-3.65-3.65m0 0a3 3 0 1 0-4.243-4.243m4.242 4.242L9.88 9.88"
            />
          </svg>
          <svg
            v-else
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            aria-hidden="true"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M2.036 12.322a1.012 1.012 0 0 1 0-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178Z"
            />
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z"
            />
          </svg>
        </button>
      </div>
    </div>

    <div class="flex items-center justify-between gap-4 text-sm">
      <label class="flex cursor-pointer items-center gap-2 text-slate-600">
        <input
          v-model="rememberMe"
          type="checkbox"
          class="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
        />
        Recordarme 30 días
      </label>
      <span class="text-slate-400" title="Próximamente">¿Olvidaste tu contraseña?</span>
    </div>

    <p v-if="formError" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
      {{ formError }}
    </p>

    <button
      type="submit"
      class="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      :disabled="authStore.loading"
    >
      {{ authStore.loading ? 'Entrando…' : 'Iniciar sesión' }}
    </button>

    <div class="flex items-center gap-3">
      <div class="h-px flex-1 bg-slate-200" />
      <span class="text-xs font-medium uppercase tracking-wide text-slate-400">o</span>
      <div class="h-px flex-1 bg-slate-200" />
    </div>

    <GoogleAuthButton label="Continuar con Google" />
  </form>
</template>
