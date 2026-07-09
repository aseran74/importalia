<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouterLink, RouterView, useRoute } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppIcon from '@/shared/components/AppIcon.vue'
import AppLogo from '@/shared/components/AppLogo.vue'

type IconName = 'campaigns' | 'orders' | 'my-campaigns' | 'plus'

interface NavItem {
  to: string
  label: string
  icon: IconName
  requiresAuth?: boolean
}

const authStore = useAuthStore()
const route = useRoute()

const sidebarOpen = ref(false)
const userMenuOpen = ref(false)

const navItems = computed<NavItem[]>(() => {
  const items: NavItem[] = [{ to: '/campaigns', label: 'Campañas', icon: 'campaigns' }]

  if (authStore.isAuthenticated) {
    items.push(
      { to: '/my-orders', label: 'Mis pedidos', icon: 'orders', requiresAuth: true },
      { to: '/my-campaigns', label: 'Mis campañas', icon: 'my-campaigns', requiresAuth: true },
      { to: '/my-campaigns/create', label: 'Importar producto', icon: 'plus', requiresAuth: true },
    )

    if (authStore.isAdmin) {
      items.push({ to: '/admin/campaigns', label: 'Admin campañas', icon: 'campaigns', requiresAuth: true })
    }
  }

  return items
})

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

function isActive(path: string): boolean {
  if (path === '/my-campaigns/create') {
    return route.path === path
  }

  if (path === '/my-campaigns') {
    return route.path === path
  }

  return route.path === path || route.path.startsWith(`${path}/`)
}

function closeSidebar(): void {
  sidebarOpen.value = false
}

async function handleLogout(): Promise<void> {
  userMenuOpen.value = false
  await authStore.logout()
}
</script>

<template>
  <div class="min-h-screen bg-slate-950 text-slate-100 lg:flex">
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-30 bg-slate-950/70 lg:hidden"
      @click="closeSidebar"
    />

    <aside
      class="fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-white/10 bg-slate-950 transition-transform lg:static lg:translate-x-0"
      :class="sidebarOpen ? 'translate-x-0' : '-translate-x-full'"
    >
      <div class="flex h-24 items-center border-b border-white/10 px-5">
        <RouterLink to="/" class="flex min-w-0 items-center">
          <AppLogo height-class="h-[4.5rem] w-auto max-w-full object-contain object-left" />
        </RouterLink>
      </div>

      <nav class="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition"
          :class="
            isActive(item.to)
              ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/20'
              : 'text-slate-400 hover:bg-white/10 hover:text-white'
          "
          @click="closeSidebar"
        >
          <AppIcon :name="item.icon" class="h-5 w-5 shrink-0" />
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="border-t border-white/10 p-3">
        <div v-if="authStore.isAuthenticated" class="rounded-xl bg-white/10 px-3 py-2.5">
          <p class="truncate text-sm font-medium text-white">{{ authStore.user?.name }}</p>
          <p class="truncate text-xs text-slate-400">{{ authStore.user?.email }}</p>
        </div>
        <RouterLink
          v-else
          to="/login"
          class="flex items-center justify-center rounded-xl bg-amber-400 px-3 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-amber-300"
          @click="closeSidebar"
        >
          Iniciar sesión
        </RouterLink>
      </div>
    </aside>

    <div class="flex min-h-screen flex-1 flex-col">
      <header class="sticky top-0 z-20 flex h-24 items-center justify-between gap-4 border-b border-white/10 bg-slate-950/85 px-4 backdrop-blur lg:px-8">
        <button
          type="button"
          class="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
          aria-label="Abrir menú"
          @click="sidebarOpen = true"
        >
          <AppIcon name="menu" />
        </button>

        <div class="hidden text-sm text-slate-400 lg:block">
          Plataforma de compras conjuntas desde China
        </div>

        <div class="ml-auto flex items-center gap-2">
          <template v-if="authStore.isAuthenticated">
            <div class="relative">
              <button
                type="button"
                class="flex items-center gap-2 rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-white/10"
                @click="userMenuOpen = !userMenuOpen"
              >
                <span class="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-xs font-bold text-slate-950">
                  {{ userInitials }}
                </span>
                <span class="hidden max-w-[8rem] truncate sm:inline">{{ authStore.user?.name }}</span>
                <AppIcon name="chevron-down" class="h-4 w-4 text-slate-500" />
              </button>

              <div
                v-if="userMenuOpen"
                class="absolute right-0 mt-2 w-44 overflow-hidden rounded-xl border border-white/10 bg-slate-900 py-1 shadow-xl shadow-black/30"
              >
                <button
                  type="button"
                  class="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-200 transition hover:bg-white/10"
                  @click="handleLogout"
                >
                  <AppIcon name="logout" class="h-4 w-4" />
                  Cerrar sesión
                </button>
              </div>
            </div>
          </template>
          <template v-else>
            <RouterLink
              to="/login"
              class="rounded-xl px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/10"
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
      </header>

      <main class="relative flex-1 overflow-hidden px-4 py-6 lg:px-8 lg:py-8">
        <div class="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(245,158,11,0.16),transparent_34%),radial-gradient(circle_at_bottom_right,rgba(16,185,129,0.10),transparent_30%)]" />
        <div class="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:44px_44px] opacity-35" />
        <div class="relative mx-auto max-w-6xl">
          <RouterView />
        </div>
      </main>
    </div>
  </div>
</template>
