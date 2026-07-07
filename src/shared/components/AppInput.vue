<script setup lang="ts">
defineProps<{
  modelValue: string
  label: string
  type?: string
  placeholder?: string
  autocomplete?: string
  inputmode?: string
  required?: boolean
  disabled?: boolean
  error?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

function onInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).value)
}
</script>

<template>
  <label class="block space-y-1.5">
    <span class="text-sm font-medium text-slate-700">{{ label }}</span>
    <input
      :value="modelValue"
      :type="type ?? 'text'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      :inputmode="inputmode"
      :required="required"
      :disabled="disabled"
      class="w-full rounded-xl border px-3.5 py-2.5 text-sm transition focus:outline-none focus:ring-2"
      :class="
        error
          ? 'border-red-300 focus:border-red-400 focus:ring-red-100'
          : 'border-slate-200 focus:border-indigo-400 focus:ring-indigo-100'
      "
      @input="onInput"
    />
    <span v-if="error" class="text-xs text-red-600">{{ error }}</span>
  </label>
</template>
