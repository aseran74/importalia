<script setup lang="ts">
import { RouterLink } from 'vue-router'
import LoginForm from '@/features/auth/components/LoginForm.vue'
</script>

<template>
  <div class="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center py-8">
    <div class="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <div class="mb-8 space-y-2 text-center">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
          Bienvenido
        </p>
        <h1 class="text-2xl font-bold text-slate-900">Inicia sesión</h1>
        <p class="text-sm text-slate-600">
          Accede para unirte a campañas y gestionar tus pedidos.
        </p>
      </div>

      <LoginForm />

      <p class="mt-6 text-center text-sm text-slate-600">
        ¿No tienes cuenta?
        <RouterLink to="/register" class="font-semibold text-indigo-600 hover:text-indigo-700">
          Regístrate
        </RouterLink>
      </p>
    </div>
  </div>
</template>
