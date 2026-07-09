<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AuthSplitLayout from '@/features/auth/components/AuthSplitLayout.vue'
import RegisterForm from '@/features/auth/components/RegisterForm.vue'
</script>

<template>
  <AuthSplitLayout
    title="Crear cuenta"
    subtitle="Regístrate para unirte a campañas de importación y gestionar tus pedidos."
    welcome-title="Empieza a importar en grupo"
    welcome-text="Accede a productos validados, reparte el contenedor con otros compradores y reduce el riesgo de importar solo."
  >
    <RegisterForm />

    <template #footer>
      ¿Ya tienes cuenta?
      <RouterLink to="/login" class="font-semibold text-indigo-600 hover:text-indigo-700">
        Inicia sesión
      </RouterLink>
    </template>
  </AuthSplitLayout>
</template>
