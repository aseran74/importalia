import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/features/auth/store/useAuthStore'
import AppLayout from '@/shared/components/AppLayout.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'landing',
      component: () => import('@/features/landing/views/LandingView.vue'),
      meta: { title: 'Importa en grupo desde China' },
    },
    {
      path: '/',
      component: AppLayout,
      children: [
        {
          path: 'campaigns',
          name: 'campaigns',
          component: () => import('@/features/campaigns/views/CampaignsView.vue'),
          meta: { title: 'Campañas' },
        },
        {
          path: 'campaigns/:id',
          name: 'campaign-detail',
          component: () => import('@/features/campaigns/views/CampaignDetailView.vue'),
          meta: { title: 'Detalle de campaña' },
        },
        {
          path: 'campaigns/:id/edit',
          name: 'campaign-edit',
          component: () => import('@/features/campaigns/views/EditCampaignView.vue'),
          meta: { requiresAuth: true, title: 'Editar campaña' },
        },
        {
          path: 'admin/campaigns',
          name: 'admin-campaigns',
          component: () => import('@/features/campaigns/views/AdminCampaignsView.vue'),
          meta: { requiresAuth: true, requiresAdmin: true, title: 'Admin campañas' },
        },
        {
          path: 'my-orders',
          name: 'my-orders',
          component: () => import('@/features/orders/views/MyOrdersView.vue'),
          meta: { requiresAuth: true, title: 'Mis pedidos' },
        },
        {
          path: 'my-campaigns',
          name: 'my-campaigns',
          component: () => import('@/features/campaigns/views/MyCampaignsView.vue'),
          meta: { requiresAuth: true, title: 'Mis campañas' },
        },
        {
          path: 'my-campaigns/create',
          name: 'create-campaign',
          component: () => import('@/features/campaigns/views/CreateCampaignView.vue'),
          meta: { requiresAuth: true, title: 'Importar producto' },
        },
      ],
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/features/auth/views/LoginView.vue'),
      meta: { guestOnly: true, title: 'Iniciar sesión' },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/features/auth/views/RegisterView.vue'),
      meta: { guestOnly: true, title: 'Registro' },
    },
    {
      path: '/verify-email',
      name: 'verify-email',
      component: () => import('@/features/auth/views/VerifyEmailView.vue'),
      meta: { guestOnly: true, title: 'Verificar email' },
    },
    {
      path: '/auth/callback',
      name: 'auth-callback',
      component: () => import('@/features/auth/views/AuthCallbackView.vue'),
      meta: { title: 'Iniciando sesión' },
    },
  ],
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach(async (to) => {
  const authStore = useAuthStore()

  if (!authStore.initialized) {
    await authStore.initialize()
  }

  const appName = import.meta.env.VITE_APP_NAME ?? 'GroupBuy China'
  document.title = to.meta.title ? `${to.meta.title} · ${appName}` : appName

  if (to.meta.requiresAuth && !authStore.isAuthenticated) {
    return {
      name: 'login',
      query: { redirect: to.fullPath },
    }
  }

  if (to.meta.requiresAdmin && !authStore.isAdmin) {
    return { name: 'campaigns' }
  }

  if (to.meta.guestOnly && authStore.isAuthenticated) {
    return { name: 'campaigns' }
  }

  if (to.name === 'verify-email' && !authStore.pendingEmail) {
    return { name: 'register' }
  }

  return true
})

export default router
