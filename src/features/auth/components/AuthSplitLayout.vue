<script setup lang="ts">
import { RouterLink } from 'vue-router'
import AppLogo from '@/shared/components/AppLogo.vue'

defineProps<{
  title: string
  subtitle: string
  welcomeTitle: string
  welcomeText: string
  heroImage?: string
}>()
</script>

<template>
  <div class="flex h-screen max-h-screen overflow-hidden bg-white">
    <div
      class="flex w-full flex-col items-center justify-center px-6 py-4 sm:px-8 lg:w-[48%] lg:items-center lg:px-10 xl:px-12"
    >
      <RouterLink
        to="/"
        :class="heroImage ? 'mb-1 flex w-full justify-center' : 'mb-4 flex w-full justify-center sm:mb-6'"
      >
        <AppLogo
          variant="on-light"
          :height-class="
            heroImage
              ? 'h-28 w-auto max-w-full object-contain object-center sm:h-32'
              : 'h-[10.5rem] w-auto max-w-full object-contain object-center'
          "
        />
      </RouterLink>

      <div class="mx-auto w-full max-w-md">
        <div :class="heroImage ? 'mb-4 space-y-1' : 'mb-8 space-y-2'">
          <h1
            :class="
              heroImage
                ? 'text-2xl font-bold tracking-tight text-slate-900'
                : 'text-3xl font-bold tracking-tight text-slate-900'
            "
          >
            {{ title }}
          </h1>
          <p class="text-sm leading-snug text-slate-500">{{ subtitle }}</p>
        </div>

        <slot />

        <p
          v-if="$slots.footer"
          :class="heroImage ? 'mt-4 text-center text-sm text-slate-500' : 'mt-8 text-center text-sm text-slate-500'"
        >
          <slot name="footer" />
        </p>
      </div>
    </div>

    <aside
      class="relative hidden overflow-hidden lg:flex lg:w-[52%] lg:rounded-l-[2.5rem]"
      aria-hidden="true"
    >
      <template v-if="heroImage">
        <img
          :src="heroImage"
          alt=""
          class="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          class="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-900/20"
        />
        <div
          class="relative z-10 flex h-full w-full flex-col items-center justify-center px-10 py-12 xl:px-14"
        >
          <div class="max-w-lg space-y-4 text-center">
            <h2 class="text-3xl font-bold leading-tight text-white xl:text-4xl">
              {{ welcomeTitle }}
            </h2>
            <p class="text-sm leading-relaxed text-slate-200/90 xl:text-base">
              {{ welcomeText }}
            </p>
          </div>
        </div>
      </template>

      <template v-else>
        <div class="auth-split-panel absolute inset-0" />
        <div class="auth-split-panel__glow" />
        <div
          class="relative z-10 flex w-full flex-col items-center justify-center px-12 py-16 text-center"
        >
          <h2 class="max-w-lg text-3xl font-bold leading-tight text-white xl:text-4xl">
            {{ welcomeTitle }}
          </h2>
          <p class="mt-4 max-w-md text-sm leading-relaxed text-indigo-100/90">
            {{ welcomeText }}
          </p>

          <div class="relative mt-14 h-72 w-full max-w-md">
            <div
              class="auth-split-card auth-split-card--chart absolute left-0 top-0 w-[72%] rounded-2xl bg-white p-5 shadow-2xl shadow-indigo-950/30"
            >
              <p class="text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                Progreso de campaña
              </p>
              <p class="mt-1 text-left text-lg font-bold text-slate-900">Contenedor Valencia</p>
              <div class="mt-4 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  class="h-full w-[68%] rounded-full bg-gradient-to-r from-indigo-500 to-amber-400"
                />
              </div>
              <div class="mt-3 flex justify-between text-xs text-slate-500">
                <span>34 / 50 uds</span>
                <span class="font-semibold text-indigo-600">68%</span>
              </div>
              <div class="mt-4 flex items-end justify-between gap-2">
                <div class="h-16 w-5 rounded-md bg-indigo-500/90" />
                <div class="h-24 w-5 rounded-md bg-indigo-300" />
                <div class="h-20 w-5 rounded-md bg-indigo-500" />
                <div class="h-28 w-5 rounded-md bg-amber-400" />
                <div class="h-14 w-5 rounded-md bg-indigo-200" />
                <div class="h-20 w-5 rounded-md bg-indigo-400" />
              </div>
            </div>

            <div
              class="auth-split-card auth-split-card--donut absolute bottom-0 right-0 w-[58%] rounded-2xl bg-white p-5 shadow-2xl shadow-indigo-950/30"
            >
              <p class="text-left text-xs font-semibold uppercase tracking-wide text-slate-400">
                Ahorro estimado
              </p>
              <p class="mt-1 text-left text-2xl font-bold text-emerald-600">-38%</p>
              <p class="mt-1 text-left text-xs text-slate-500">vs. importación en solitario</p>
              <div class="relative mx-auto mt-4 h-24 w-24">
                <div
                  class="absolute inset-0 rounded-full"
                  style="background: conic-gradient(#4f46e5 0 42%, #fbbf24 42% 68%, #c7d2fe 68% 100%)"
                />
                <div class="absolute inset-3 rounded-full bg-white" />
              </div>
              <div class="mt-3 flex justify-center gap-3 text-[10px] text-slate-500">
                <span class="flex items-center gap-1">
                  <span class="h-2 w-2 rounded-full bg-indigo-600" /> Producto
                </span>
                <span class="flex items-center gap-1">
                  <span class="h-2 w-2 rounded-full bg-amber-400" /> Logística
                </span>
              </div>
            </div>
          </div>
        </div>
      </template>
    </aside>
  </div>
</template>

<style scoped>
.auth-split-panel {
  background: linear-gradient(145deg, #312e81 0%, #4338ca 42%, #2563eb 100%);
}

.auth-split-panel__glow {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(circle at 20% 20%, rgb(251 191 36 / 0.18), transparent 42%),
    radial-gradient(circle at 80% 75%, rgb(255 255 255 / 0.12), transparent 38%);
}

.auth-split-card {
  animation: auth-card-float 6s ease-in-out infinite;
}

.auth-split-card--donut {
  animation-delay: 1.2s;
}

@keyframes auth-card-float {
  0%,
  100% {
    transform: translateY(0);
  }

  50% {
    transform: translateY(-8px);
  }
}
</style>
