<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import AppIcon from '@/shared/components/AppIcon.vue'

const props = defineProps<{
  modelValue: File[]
  maxFiles?: number
  existingUrls?: string[]
}>()

const emit = defineEmits<{
  'update:modelValue': [files: File[]]
  'update:existingUrls': [urls: string[]]
}>()

const max = computed(() => props.maxFiles ?? 5)
const isDragging = ref(false)
const previews = ref<{ file: File; url: string }[]>([])

function syncPreviews(files: File[]): void {
  previews.value.forEach((item) => URL.revokeObjectURL(item.url))
  previews.value = files.map((file) => ({ file, url: URL.createObjectURL(file) }))
}

function addFiles(incoming: File[]): void {
  const images = incoming.filter((file) => file.type.startsWith('image/'))
  const merged = [...props.modelValue, ...images].slice(0, max.value)
  syncPreviews(merged)
  emit('update:modelValue', merged)
}

function onFileInput(event: Event): void {
  addFiles(Array.from((event.target as HTMLInputElement).files ?? []))
  ;(event.target as HTMLInputElement).value = ''
}

function onDrop(event: DragEvent): void {
  isDragging.value = false
  addFiles(Array.from(event.dataTransfer?.files ?? []))
}

function removeAt(index: number): void {
  const next = props.modelValue.filter((_, i) => i !== index)
  syncPreviews(next)
  emit('update:modelValue', next)
}

function removeExisting(url: string): void {
  emit('update:existingUrls', (props.existingUrls ?? []).filter((item) => item !== url))
}

onUnmounted(() => {
  previews.value.forEach((item) => URL.revokeObjectURL(item.url))
})
</script>

<template>
  <div class="space-y-3">
    <label
      class="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition"
      :class="
        isDragging
          ? 'border-indigo-400 bg-indigo-50'
          : 'border-slate-300 bg-slate-50 hover:border-indigo-300 hover:bg-indigo-50/50'
      "
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent="onDrop"
    >
      <AppIcon name="box" class="mb-2 h-8 w-8 text-indigo-500" />
      <p class="text-sm font-medium text-slate-800">Arrastra fotos del producto aquí</p>
      <p class="mt-1 text-xs text-slate-500">o haz clic para seleccionar (máx. {{ max }})</p>
      <input
        type="file"
        accept="image/*"
        multiple
        class="sr-only"
        @change="onFileInput"
      />
    </label>

    <div
      v-if="(props.existingUrls?.length ?? 0) > 0 || previews.length > 0"
      class="grid grid-cols-3 gap-2 sm:grid-cols-5"
    >
      <div
        v-for="url in props.existingUrls"
        :key="url"
        class="group relative aspect-square overflow-hidden rounded-xl border border-slate-200"
      >
        <img :src="url" alt="" class="h-full w-full object-cover" />
        <span
          class="absolute bottom-1 left-1 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold text-white"
        >
          Actual
        </span>
        <button
          type="button"
          class="absolute right-1 top-1 rounded-md bg-red-600/80 px-1.5 py-0.5 text-xs font-semibold text-white opacity-0 transition group-hover:opacity-100"
          @click="removeExisting(url)"
        >
          ✕
        </button>
      </div>
      <div
        v-for="(item, index) in previews"
        :key="item.url"
        class="group relative aspect-square overflow-hidden rounded-xl border border-slate-200"
      >
        <img :src="item.url" alt="" class="h-full w-full object-cover" />
        <button
          type="button"
          class="absolute right-1 top-1 rounded-md bg-black/60 px-1.5 py-0.5 text-xs text-white opacity-0 transition group-hover:opacity-100"
          @click="removeAt(index)"
        >
          ✕
        </button>
      </div>
    </div>
  </div>
</template>
