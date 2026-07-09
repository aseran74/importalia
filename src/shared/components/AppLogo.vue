<script setup lang="ts">
withDefaults(
  defineProps<{
    heightClass?: string
    variant?: 'default' | 'on-light'
  }>(),
  {
    heightClass: 'h-20 w-auto max-w-[24rem] object-contain object-left',
    variant: 'default',
  },
)
</script>

<template>
  <img
    src="/images/logo/Logo3.png"
    alt="Importalia — Conectando mercados"
    :class="[heightClass, variant === 'on-light' && 'brightness-0']"
  />
</template>
