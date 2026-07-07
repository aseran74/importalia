<script setup lang="ts">
withDefaults(
  defineProps<{
    heightClass?: string
  }>(),
  {
    heightClass: 'h-20 w-auto max-w-[24rem] object-contain object-left',
  },
)
</script>

<template>
  <img
    src="/images/logo/Logo3.png"
    alt="Importalia — Conectando mercados"
    :class="heightClass"
  />
</template>
