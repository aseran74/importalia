<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppLogo from '@/shared/components/AppLogo.vue'

const authStore = useAuthStore()

const userInitials = computed(() => {
  const name = authStore.user?.name ?? ''
  return (
    name
      .split(' ')
      .map((part) => part.charAt(0))
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U'
  )
})

async function handleLogout(): Promise<void> {
  await authStore.logout()
}
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100">
    <header
      class="sticky top-0 z-30 border-b border-white/10 bg-slate-950/90 backdrop-blur"
    >
      <div
        class="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        <div class="flex min-w-0 items-center gap-4">
          <RouterLink to="/" class="shrink-0">
            <AppLogo height-class="h-12 w-auto max-w-[10rem] object-contain object-left" />
          </RouterLink>
          <RouterLink
            to="/campaigns"
            class="hidden text-sm font-medium text-slate-400 transition hover:text-white sm:inline"
          >
            Campañas
          </RouterLink>
          <RouterLink
            v-if="authStore.isAdmin"
            to="/admin/campaigns"
            class="hidden text-sm font-medium text-amber-300 transition hover:text-amber-200 sm:inline"
          >
            Admin
          </RouterLink>
        </div>

        <div class="flex items-center gap-2">
          <template v-if="authStore.isAuthenticated">
            <RouterLink
              to="/my-orders"
              class="hidden rounded-xl px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white md:inline"
            >
              Mis pedidos
            </RouterLink>
            <span
              class="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm text-slate-200 md:inline-flex"
            >
              <span
                class="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-xs font-bold text-slate-950"
              >
                {{ userInitials }}
              </span>
              <span class="max-w-[8rem] truncate">{{ authStore.user?.name }}</span>
            </span>
            <button
              type="button"
              class="rounded-xl px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
              @click="handleLogout"
            >
              Salir
            </button>
          </template>
          <template v-else>
            <RouterLink
              to="/login"
              class="rounded-xl px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              Entrar
            </RouterLink>
            <RouterLink
              to="/register"
              class="rounded-xl bg-amber-400 px-3 py-2 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
            >
              Registro
            </RouterLink>
          </template>
        </div>
      </div>
    </header>

    <slot />
  </div>
</template>
