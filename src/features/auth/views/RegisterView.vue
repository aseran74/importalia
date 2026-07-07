<script setup lang="ts">
import { RouterLink } from 'vue-router'
import RegisterForm from '@/features/auth/components/RegisterForm.vue'
</script>

<template>
  <div class="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center py-8">
    <div class="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
      <div class="mb-8 space-y-2 text-center">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">
          Empezar
        </p>
        <h1 class="text-2xl font-bold text-slate-900">Crea tu cuenta</h1>
        <p class="text-sm text-slate-600">
          Únete a compras conjuntas desde China con precios de mayorista.
        </p>
      </div>

      <RegisterForm />

      <p class="mt-6 text-center text-sm text-slate-600">
        ¿Ya tienes cuenta?
        <RouterLink to="/login" class="font-semibold text-indigo-600 hover:text-indigo-700">
          Inicia sesión
        </RouterLink>
      </p>
    </div>
  </div>
</template>
