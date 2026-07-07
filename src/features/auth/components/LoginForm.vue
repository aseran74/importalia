<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppButton from '@/shared/components/AppButton.vue'
import AppInput from '@/shared/components/AppInput.vue'
import GoogleAuthButton from '@/features/auth/components/GoogleAuthButton.vue'

const emit = defineEmits<{
  success: []
}>()

const authStore = useAuthStore()
const route = useRoute()
const router = useRouter()

const email = ref('')
const password = ref('')
const formError = ref<string | null>(null)

async function handleSubmit(): Promise<void> {
  formError.value = null
  authStore.clearError()

  try {
    await authStore.login(email.value.trim(), password.value)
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
  <div class="space-y-4">
    <GoogleAuthButton />

    <div class="flex items-center gap-3">
      <div class="h-px flex-1 bg-slate-200" />
      <span class="text-xs font-medium uppercase tracking-wide text-slate-400">o con email</span>
      <div class="h-px flex-1 bg-slate-200" />
    </div>

    <form class="space-y-4" @submit.prevent="handleSubmit">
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
      autocomplete="current-password"
      placeholder="••••••••"
      required
    />

    <p v-if="formError" class="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
      {{ formError }}
    </p>

    <AppButton type="submit" class="w-full" :loading="authStore.loading">
      Entrar
    </AppButton>
    </form>
  </div>
</template>
