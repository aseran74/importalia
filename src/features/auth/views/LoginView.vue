<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AuthSplitLayout from '@/features/auth/components/AuthSplitLayout.vue'
import LoginForm from '@/features/auth/components/LoginForm.vue'
</script>

<template>
  <AuthSplitLayout
    title="Iniciar sesión"
    subtitle="¡Bienvenido de nuevo! Introduce tus datos para acceder a tus campañas y pedidos."
    welcome-title="Bienvenido de nuevo a Importalia"
    welcome-text="Únete a compras conjuntas desde China, comparte contenedor y reduce costes de transporte, aduanas y validación."
    hero-image="/images/Hero.png"
  >
    <LoginForm />

    <template #footer>
      ¿No tienes cuenta?
      <RouterLink to="/register" class="font-semibold text-indigo-600 hover:text-indigo-700">
        Regístrate
      </RouterLink>
    </template>
  </AuthSplitLayout>
</template>
