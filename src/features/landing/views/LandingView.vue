<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import AppLogo from '@/shared/components/AppLogo.vue'

interface SeaPoint {
  id: string
  label: string
  x: number
  y: number
  rotation: number
}

const appName = 'Importalia'
const mobileMenuOpen = ref(false)
const selectedSeaPointId = ref('sea-point-five')
const heroSection = ref<HTMLElement | null>(null)
const heroImage = ref<HTMLImageElement | null>(null)

const steps = [
  {
    number: '01',
    title: 'Porque nadie compra a ciegas',
    description:
      'Un tester en China o en España pone a prueba la calidad del producto real antes de que el grupo mueva un euro. Comprueba que el producto es lo que promete y que la calidad aguanta: fotos, vídeo y veredicto sin filtros, para que decidas con la verdad delante, no con una foto de catálogo.',
  },
  {
    number: '02',
    title: 'Reservas tu plaza, no tu incertidumbre',
    description:
      'Cada proyecto abre un número fijo de plazas: las que caben en el contenedor. Entras, reservas la tuya y ves en tiempo real cuántas quedan libres.',
  },
  {
    number: '03',
    title: 'Un contenedor, un ahorro repartido',
    description:
      'Flete, aduanas, gestión y transitario se dividen entre todo el grupo. Tú pagas tu producto y tu parte proporcional del contenedor. Nada más. Sin letra pequeña.',
  },
] as const

const comparisonRows = [
  {
    aloneTitle: 'Costes fijos de aduanas y contenedor al 100%',
    aloneDescription:
      'Pagas lo mismo por la gestión traigas un palé o diez, mermando tu margen de beneficio.',
    groupTitle: 'Costes logísticos divididos entre el grupo',
    groupDescription:
      'El contenedor y los trámites aduaneros se prorratean. Solo pagas por el espacio exacto que usas.',
  },
  {
    aloneTitle: 'Validación a ciegas o muestras costosas',
    aloneDescription:
      'Pedir muestras por avión es prohibitivo y comprar sin ver es una lotería con tu capital.',
    groupTitle: 'Validación en origen e inspección grupal',
    groupDescription:
      'Verificamos la calidad del lote en la fábrica en China antes de dar luz verde al envío marítimo.',
  },
  {
    aloneTitle: 'Peleas burocráticas e incertidumbre',
    aloneDescription:
      'Tú gestionas los aranceles, bloqueos en puerto y la comunicación en diferentes zonas horarias.',
    groupTitle: 'Operación delegada llave en mano',
    groupDescription:
      'Nos encargamos de toda la documentación y de la entrega final en tus instalaciones sin sorpresas.',
  },
] as const

const fallbackSeaPoints: SeaPoint[] = [
  { id: 'sea-point-one', label: 'Punto marítimo 1', x: 58, y: 37, rotation: 7 },
  { id: 'sea-point-two', label: 'Punto marítimo 2', x: 69, y: 44, rotation: 5 },
  { id: 'sea-point-three', label: 'Punto marítimo 3', x: 80, y: 54, rotation: 6 },
  { id: 'sea-point-four', label: 'Punto marítimo 4', x: 64, y: 69, rotation: 4 },
  { id: 'sea-point-five', label: 'Punto marítimo 5', x: 86, y: 70, rotation: 6 },
] as const

const seaPoints = ref<SeaPoint[]>([...fallbackSeaPoints])

const selectedSeaPoint = computed(
  () => seaPoints.value.find((point) => point.id === selectedSeaPointId.value) ?? seaPoints.value[0],
)

const cargoBoatStyle = computed(() => ({
  left: `${selectedSeaPoint.value.x}%`,
  top: `${selectedSeaPoint.value.y}%`,
  '--ship-rotation': `${selectedSeaPoint.value.rotation}deg`,
}))

function isSeaPixel(red: number, green: number, blue: number): boolean {
  return blue > 80 && green > 55 && blue > red + 28 && green > red + 12 && blue >= green * 0.72
}

function getRenderedImageMetrics(section: HTMLElement, image: HTMLImageElement) {
  const rect = section.getBoundingClientRect()
  const naturalWidth = image.naturalWidth
  const naturalHeight = image.naturalHeight
  const scale = Math.max(rect.width / naturalWidth, rect.height / naturalHeight)
  const renderedWidth = naturalWidth * scale
  const renderedHeight = naturalHeight * scale
  const isMobile = window.matchMedia('(max-width: 640px)').matches
  const objectPositionX = isMobile ? 0.55 : 0.5
  const objectPositionY = isMobile ? 1 : 0.5

  return {
    rect,
    scale,
    offsetX: (rect.width - renderedWidth) * objectPositionX,
    offsetY: (rect.height - renderedHeight) * objectPositionY,
    naturalWidth,
    naturalHeight,
  }
}

function visiblePointToImagePixel(
  xPercent: number,
  yPercent: number,
  metrics: ReturnType<typeof getRenderedImageMetrics>,
) {
  return {
    x: Math.round((metrics.rect.width * (xPercent / 100) - metrics.offsetX) / metrics.scale),
    y: Math.round((metrics.rect.height * (yPercent / 100) - metrics.offsetY) / metrics.scale),
  }
}

function updateSeaPointsFromHero(): void {
  const section = heroSection.value
  const image = heroImage.value

  if (!section || !image || !image.complete || image.naturalWidth === 0) return

  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return

  ctx.drawImage(image, 0, 0)
  const metrics = getRenderedImageMetrics(section, image)

  const updatedPoints: SeaPoint[] = []

  fallbackSeaPoints.forEach((target, index) => {
    let bestPoint: SeaPoint | null = null
    let bestScore = Number.POSITIVE_INFINITY

    for (let radius = 0; radius <= 22; radius += 2) {
      for (let dx = -radius; dx <= radius; dx += 2) {
        for (let dy = -radius; dy <= radius; dy += 2) {
          const candidateX = Math.min(92, Math.max(50, target.x + dx))
          const candidateY = Math.min(78, Math.max(34, target.y + dy))
          const pixel = visiblePointToImagePixel(candidateX, candidateY, metrics)

          if (
            pixel.x < 0 ||
            pixel.y < 0 ||
            pixel.x >= metrics.naturalWidth ||
            pixel.y >= metrics.naturalHeight
          ) {
            continue
          }

          const [red, green, blue] = ctx.getImageData(pixel.x, pixel.y, 1, 1).data
          if (!isSeaPixel(red, green, blue)) continue

          const tooClose = updatedPoints.some((point) => {
            const distance = Math.hypot(candidateX - point.x, candidateY - point.y)
            return distance < 7
          })
          if (tooClose) continue

          const score = Math.hypot(candidateX - target.x, candidateY - target.y) + index * 0.01
          if (score < bestScore) {
            bestScore = score
            bestPoint = { ...target, x: candidateX, y: candidateY }
          }
        }
      }

      if (bestPoint) break
    }

    updatedPoints.push(bestPoint ?? target)
  })

  seaPoints.value = updatedPoints
}

function scheduleSeaPointUpdate(): void {
  void nextTick(() => {
    window.requestAnimationFrame(updateSeaPointsFromHero)
  })
}

onMounted(() => {
  scheduleSeaPointUpdate()
  window.addEventListener('resize', scheduleSeaPointUpdate)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', scheduleSeaPointUpdate)
})
</script>

<template>
  <div class="min-h-screen bg-[#07162b] font-sans text-slate-100">
    <!-- Nav fija sobre el hero -->
    <header class="fixed inset-x-0 top-0 z-50 bg-transparent">
      <div class="mx-auto flex h-24 max-w-6xl items-center justify-between gap-4 px-4 sm:h-28 sm:px-6">
        <RouterLink to="/" class="flex shrink-0 items-center" @click="mobileMenuOpen = false">
          <AppLogo
            height-class="h-20 w-auto max-w-[18rem] object-contain object-left sm:h-32 sm:max-w-[36rem]"
          />
        </RouterLink>

        <nav class="hidden items-center gap-8 text-sm font-medium text-white/80 md:flex">
          <a href="#como-funciona" class="transition hover:text-white">Cómo funciona</a>
          <RouterLink to="/campaigns" class="transition hover:text-white">
            Proyectos activos
          </RouterLink>
        </nav>

        <div class="hidden items-center gap-2 md:flex">
          <RouterLink
            to="/login"
            class="rounded-xl border border-sky-300/30 bg-sky-950/45 px-4 py-2 text-sm font-bold text-sky-50 shadow-lg shadow-sky-950/20 backdrop-blur-sm transition hover:border-sky-200/50 hover:bg-sky-800/55 hover:text-white"
          >
            Entrar
          </RouterLink>
          <RouterLink
            to="/campaigns"
            class="rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-slate-900 transition hover:bg-amber-300"
          >
            Ver proyectos
          </RouterLink>
        </div>

        <button
          type="button"
          class="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/20 bg-slate-950/30 text-white backdrop-blur-sm transition hover:bg-slate-950/45 md:hidden"
          :aria-expanded="mobileMenuOpen"
          aria-controls="landing-mobile-menu"
          aria-label="Abrir menú"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <span class="sr-only">Menú</span>
          <span class="flex w-5 flex-col gap-1.5">
            <span
              class="h-0.5 rounded-full bg-current transition"
              :class="mobileMenuOpen ? 'translate-y-2 rotate-45' : ''"
            />
            <span
              class="h-0.5 rounded-full bg-current transition"
              :class="mobileMenuOpen ? 'opacity-0' : ''"
            />
            <span
              class="h-0.5 rounded-full bg-current transition"
              :class="mobileMenuOpen ? '-translate-y-2 -rotate-45' : ''"
            />
          </span>
        </button>
      </div>

      <div
        v-if="mobileMenuOpen"
        id="landing-mobile-menu"
        class="mx-4 rounded-2xl border border-white/15 bg-slate-950/85 p-3 text-white shadow-2xl shadow-slate-950/30 backdrop-blur-md md:hidden"
      >
        <a
          href="#como-funciona"
          class="block rounded-xl px-4 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
          @click="mobileMenuOpen = false"
        >
          Cómo funciona
        </a>
        <RouterLink
          to="/campaigns"
          class="block rounded-xl px-4 py-3 text-sm font-semibold text-white/90 transition hover:bg-white/10"
          @click="mobileMenuOpen = false"
        >
          Proyectos activos
        </RouterLink>
        <RouterLink
          to="/login"
          class="mt-2 block rounded-xl border border-sky-300/30 bg-sky-950/60 px-4 py-3 text-center text-sm font-bold text-sky-50 shadow-lg shadow-sky-950/20 transition hover:bg-sky-800/60"
          @click="mobileMenuOpen = false"
        >
          Entrar
        </RouterLink>
        <RouterLink
          to="/campaigns"
          class="mt-2 block rounded-xl bg-amber-400 px-4 py-3 text-center text-sm font-bold text-slate-900 transition hover:bg-amber-300"
          @click="mobileMenuOpen = false"
        >
          Ver proyectos
        </RouterLink>
      </div>
    </header>

    <!-- Hero pantalla completa -->
    <section ref="heroSection" class="relative min-h-[140vh] overflow-hidden">
      <img
        ref="heroImage"
        src="/images/Hero.png"
        alt="Rutas marítimas de importación desde China hacia España y Europa"
        class="landing-hero-orbit absolute inset-0 h-full w-full object-cover"
        @load="scheduleSeaPointUpdate"
      />
      <div
        class="absolute inset-0 bg-gradient-to-r from-slate-950/55 via-slate-950/35 to-slate-950/10"
      />
      <div
        class="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-slate-950/15"
      />
      <div class="landing-map-points absolute inset-0 z-20">
        <button
          v-for="point in seaPoints"
          :key="point.id"
          type="button"
          class="landing-sea-point"
          :class="{ 'landing-sea-point-active': selectedSeaPointId === point.id }"
          :style="{ left: `${point.x}%`, top: `${point.y}%` }"
          :aria-label="`Mover barco a ${point.label}`"
          @click="selectedSeaPointId = point.id"
        />
      </div>
      <div
        class="landing-cargo-boat pointer-events-none absolute z-[19]"
        :style="cargoBoatStyle"
        aria-hidden="true"
      >
        <img
          src="/images/carguero-2-remove.png"
          alt=""
          class="landing-cargo-boat-image w-24 opacity-75 brightness-75 saturate-90 drop-shadow-[0_18px_18px_rgba(0,0,0,0.45)] sm:w-32 lg:w-40"
        />
      </div>

      <div class="relative z-10 flex min-h-[140vh] items-center px-4 pb-56 pt-32 sm:px-6 lg:pb-72">
        <div class="mx-auto w-full max-w-6xl">
          <div class="max-w-2xl space-y-8">
            <p
              class="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-400/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-amber-300"
            >
              Compras conjuntas · China → España
            </p>

            <div class="space-y-4 rounded-2xl border border-white/10 bg-slate-950/40 p-6 backdrop-blur-sm sm:p-8">
              <h1 class="text-4xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
                Importa en grupo.<br />
                <span class="text-amber-400">Paga solo tu parte.</span>
              </h1>
              <p class="max-w-xl text-lg leading-relaxed text-slate-100">
                Únete a compradores como tú, comparte un contenedor completo desde China, y ahorra
                hasta un
                <strong class="font-semibold text-white">70%</strong>
                en gastos de importación frente a comprar en solitario.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-3">
              <RouterLink
                to="/campaigns"
                class="inline-flex items-center justify-center rounded-xl bg-amber-400 px-5 py-3 text-sm font-bold text-slate-900 shadow-lg shadow-amber-400/25 transition hover:bg-amber-300"
              >
                Ver proyectos activos
              </RouterLink>
              <a
                href="#como-funciona"
                class="inline-flex items-center justify-center rounded-xl border border-white/30 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                Cómo funciona
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Problema -->
    <section id="problema" class="bg-slate-950 py-20 text-white">
      <div class="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <p class="text-sm font-semibold uppercase tracking-[0.2em] text-amber-400">
          El problema
        </p>
        <h2 class="mt-4 text-3xl font-bold leading-tight sm:text-4xl">
          Comprar en China es barato.<br />Traerlo a España, no.
        </h2>
        <p class="mt-6 text-lg leading-relaxed text-slate-300">
          En Importalia nos especializamos en
          <strong class="text-white">campañas de productos chinos de calidad</strong>
          : desde motocicletas y bicis eléctricas hasta tiendas de campaña hinchables o tablas de
          jetsurf. Como ventaja, tenemos un
          <strong class="text-white">ojeador que comprueba la calidad</strong>
          de los productos, a la vez que compartimos los gastos de aduanas, transporte y
          certificaciones y homologaciones para que sean
          <strong class="text-white">mucho menores</strong>.
        </p>
      </div>
    </section>

    <!-- Cómo funciona -->
    <section id="como-funciona" class="bg-[#07162b] py-20 sm:py-24">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="max-w-2xl">
          <p class="text-sm font-semibold uppercase tracking-[0.2em] text-amber-300">
            Cómo funciona
          </p>
          <h2 class="mt-3 text-3xl font-bold text-white sm:text-4xl">
            Tres pasos para importar sin ir a ciegas
          </h2>
        </div>

        <ol class="mt-12 grid gap-6 lg:grid-cols-3">
          <li
            v-for="step in steps"
            :key="step.number"
            class="group relative overflow-hidden rounded-2xl border border-sky-300/15 bg-[linear-gradient(135deg,#0b1f3a_0%,#102a4d_48%,#07162b_100%)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_18px_45px_rgba(0,0,0,0.22)] transition hover:-translate-y-1 hover:border-amber-300/50 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_24px_55px_rgba(0,0,0,0.30)]"
          >
            <div
              class="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent"
            />
            <div
              class="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-sky-300/10 blur-2xl transition group-hover:bg-amber-300/15"
            />
            <span class="relative text-4xl font-extrabold text-sky-100/25 transition group-hover:text-amber-300">
              {{ step.number }}
            </span>
            <h3 class="relative mt-4 text-xl font-bold text-white">
              {{ step.title }}
            </h3>
            <p class="relative mt-3 text-sm leading-relaxed text-slate-300">
              {{ step.description }}
            </p>
          </li>
        </ol>
      </div>
    </section>

    <!-- Comparativa -->
    <section id="comparativa" class="relative overflow-hidden bg-[#07162b] py-20 sm:py-24">
      <div
        class="pointer-events-none absolute left-1/2 top-16 h-80 w-80 -translate-x-1/2 rounded-full bg-amber-300/25 blur-3xl"
        aria-hidden="true"
      />
      <div
        class="pointer-events-none absolute bottom-10 right-0 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
        aria-hidden="true"
      />

      <div class="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div class="mx-auto max-w-3xl text-center">
          <span
            class="inline-block rounded-full bg-amber-300/15 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-amber-300"
          >
            Comparativa
          </span>
          <h2 class="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Por qué funciona mejor que comprar solo
          </h2>
          <p class="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
            No cambia el producto: cambia la forma de traerlo.
            <span class="font-semibold text-white">{{ appName }}</span>
            reparte los costes fijos, valida antes de comprar y convierte una importación solitaria
            en una operación acompañada.
          </p>
        </div>

        <div class="mt-14 grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-stretch">
          <div
            class="rounded-[1.5rem] border border-sky-300/15 bg-slate-950/30 p-6 text-center shadow-xl shadow-black/15 backdrop-blur-sm transition-all hover:border-sky-200/30"
          >
            <span
              class="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-red-400/10 text-lg font-black text-red-300"
              aria-hidden="true"
            >
              ✕
            </span>
            <p class="mt-4 text-xs font-bold uppercase tracking-widest text-slate-400">
              Comprar en solitario
            </p>
            <p class="mt-2 text-lg font-semibold text-slate-200">
              Asumes todo el riesgo y coste fijo
            </p>
          </div>

          <div
            class="hidden items-center justify-center rounded-full border border-sky-300/15 bg-slate-950/45 px-4 text-xs font-black uppercase tracking-[0.25em] text-slate-400 shadow-sm md:flex"
          >
            vs
          </div>

          <div
            class="relative overflow-hidden rounded-[1.5rem] border-2 border-amber-500 bg-slate-950 p-6 text-center text-white shadow-xl shadow-amber-500/10 transition-all hover:shadow-2xl hover:shadow-amber-500/15"
          >
            <div
              class="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full bg-amber-400/20 blur-2xl"
              aria-hidden="true"
            />
            <span
              class="absolute right-5 top-5 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-950"
            >
              Recomendado
            </span>
            <span
              class="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-400 text-lg font-black text-slate-950"
              aria-hidden="true"
            >
              ✓
            </span>
            <p class="mt-4 text-xs font-bold uppercase tracking-widest text-amber-300">
              Con {{ appName }}
            </p>
            <p class="mt-2 text-lg font-bold text-white">
              Logística y validación compartida
            </p>
          </div>
        </div>

        <div class="mt-6 overflow-hidden rounded-[1.75rem] border border-sky-300/15 bg-slate-950/35 shadow-2xl shadow-black/20 backdrop-blur-sm">
          <div
            v-for="(row, index) in comparisonRows"
            :key="row.aloneTitle"
            class="grid border-t border-sky-300/10 first:border-t-0 md:grid-cols-[4.5rem_1fr_1fr]"
          >
            <div
              class="hidden items-center justify-center bg-slate-950/45 text-sm font-black text-slate-500 md:flex"
            >
              {{ String(index + 1).padStart(2, '0') }}
            </div>

            <div class="p-5 md:border-l md:border-sky-300/10 md:p-6">
              <p class="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400 md:hidden">
                En solitario · {{ String(index + 1).padStart(2, '0') }}
              </p>
              <div class="flex gap-3">
                <span
                  class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-red-400/10 text-sm font-black text-red-300"
                  aria-hidden="true"
                >
                  ✕
                </span>
                <div>
                  <p class="font-semibold text-slate-200">{{ row.aloneTitle }}</p>
                  <p class="mt-1 text-sm leading-relaxed text-slate-400">
                    {{ row.aloneDescription }}
                  </p>
                </div>
              </div>
            </div>

            <div
              class="border-t border-amber-300/20 bg-amber-300/10 p-5 md:border-l md:border-t-0 md:border-amber-300/25 md:p-6"
            >
              <p class="mb-2 text-xs font-bold uppercase tracking-wide text-amber-800 md:hidden">
                Con {{ appName }}
              </p>
              <div class="flex gap-3">
                <span
                  class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-black text-emerald-700"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <div>
                  <p class="font-bold text-white">{{ row.groupTitle }}</p>
                  <p class="mt-1 text-sm leading-relaxed text-slate-300">
                    {{ row.groupDescription }}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <p class="mx-auto mt-6 max-w-2xl text-center text-sm leading-relaxed text-slate-400">
          Cada campaña muestra su desglose antes de abrir reservas: producto, validación, logística
          y costes de importación.
        </p>
      </div>
    </section>

    <!-- Ejemplo práctico -->
    <section class="relative overflow-hidden bg-[#07162b] py-20 sm:py-24">
      <div
        class="pointer-events-none absolute left-0 top-1/3 h-80 w-80 rounded-full bg-red-400/10 blur-3xl"
        aria-hidden="true"
      />
      <div
        class="pointer-events-none absolute bottom-10 right-10 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl"
        aria-hidden="true"
      />

      <div class="relative mx-auto max-w-6xl px-4 sm:px-6">
        <div class="mx-auto max-w-3xl text-center">
          <span
            class="inline-block rounded-full bg-sky-300/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.2em] text-sky-200"
          >
            Ejemplo real
          </span>
          <h2 class="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            Una moto eléctrica no se compra solo por la foto
          </h2>
          <p class="mx-auto mt-4 max-w-2xl text-lg leading-relaxed text-slate-300">
            El precio de fábrica puede parecer irresistible, pero el coste real aparece cuando llega:
            calidad dudosa, certificaciones incompletas, aduanas caras y transporte que nadie había
            calculado bien.
          </p>
        </div>

        <div
          class="landing-moto-stage relative mx-auto mt-12 flex min-h-[18rem] max-w-4xl items-center justify-center overflow-hidden rounded-[2.5rem] border border-emerald-300/20 bg-[radial-gradient(circle_at_center,rgba(16,185,129,0.18),transparent_38%),linear-gradient(135deg,rgba(15,23,42,0.72),rgba(7,22,43,0.92))] p-8 shadow-2xl shadow-black/25"
        >
          <div
            class="pointer-events-none absolute left-10 top-8 rounded-full border border-red-300/20 bg-red-400/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-red-200"
          >
            Sin validar
          </div>
          <div
            class="pointer-events-none absolute right-8 top-8 rounded-full border border-emerald-300/25 bg-emerald-300/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-emerald-100"
          >
            Validada
          </div>
          <div
            class="pointer-events-none absolute bottom-8 left-8 hidden rounded-2xl border border-sky-300/15 bg-slate-950/50 px-4 py-3 text-sm font-semibold text-slate-200 backdrop-blur sm:block"
          >
            Calidad probada
          </div>
          <div
            class="pointer-events-none absolute bottom-8 right-8 hidden rounded-2xl border border-amber-300/20 bg-amber-300/10 px-4 py-3 text-sm font-semibold text-amber-100 backdrop-blur sm:block"
          >
            Costes compartidos
          </div>
          <div
            class="pointer-events-none absolute bottom-10 left-1/2 h-10 w-64 -translate-x-1/2 rounded-full bg-emerald-300/25 blur-xl"
            aria-hidden="true"
          />
          <img
            src="/images/Moto3.png"
            alt="Moto eléctrica validada por Importalia"
            class="landing-moto-image relative z-10 w-full min-w-0 max-w-[17rem] drop-shadow-[0_28px_45px_rgba(16,185,129,0.28)] sm:max-w-sm"
            loading="lazy"
          />
        </div>

        <div class="mt-12 grid gap-5 lg:grid-cols-2">
          <article
            class="relative overflow-hidden rounded-[2rem] border border-red-300/20 bg-red-950/15 p-6 shadow-2xl shadow-black/20 sm:p-8"
          >
            <div
              class="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-red-400/10 blur-2xl"
              aria-hidden="true"
            />
            <div class="relative">
              <div class="flex items-center gap-3">
                <span
                  class="flex h-11 w-11 items-center justify-center rounded-2xl bg-red-400/10 text-xl font-black text-red-300"
                  aria-hidden="true"
                >
                  ✕
                </span>
                <div>
                  <p class="text-xs font-bold uppercase tracking-[0.2em] text-red-200/80">
                    Compra a ciegas
                  </p>
                  <h3 class="mt-1 text-2xl font-black text-white">Barata al principio, cara al final</h3>
                </div>
              </div>

              <ul class="mt-7 space-y-4 text-sm leading-relaxed text-slate-300">
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-red-300" />
                  La moto llega y la calidad real no se parece a la foto del catálogo.
                </li>
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-red-300" />
                  Faltan certificaciones o documentación técnica para venderla con tranquilidad.
                </li>
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-red-300" />
                  Aduanas, transporte y gestión se pagan en solitario, sin nadie con quien repartirlos.
                </li>
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-red-300" />
                  Si el producto falla, el problema ya está en tu almacén y el margen desaparece.
                </li>
              </ul>
            </div>
          </article>

          <article
            class="relative overflow-hidden rounded-[2rem] border border-emerald-300/25 bg-emerald-300/10 p-6 shadow-2xl shadow-emerald-950/20 sm:p-8"
          >
            <div
              class="pointer-events-none absolute -right-20 -top-20 h-48 w-48 rounded-full bg-emerald-300/15 blur-2xl"
              aria-hidden="true"
            />
            <span
              class="absolute right-6 top-6 rounded-full bg-amber-400 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-slate-950"
            >
              Con Importalia
            </span>
            <div class="relative">
              <div class="flex items-center gap-3 pr-24">
                <span
                  class="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-300 text-xl font-black text-slate-950"
                  aria-hidden="true"
                >
                  ✓
                </span>
                <div>
                  <p class="text-xs font-bold uppercase tracking-[0.2em] text-emerald-200">
                    Producto validado
                  </p>
                  <h3 class="mt-1 text-2xl font-black text-white">Compras con pruebas, no promesas</h3>
                </div>
              </div>

              <ul class="mt-7 space-y-4 text-sm leading-relaxed text-slate-200">
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                  Un tester revisa una unidad real antes de que el grupo comprometa dinero.
                </li>
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                  Se comprueba calidad, acabados, funcionamiento y documentación del producto.
                </li>
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                  Certificaciones, aduanas, flete y transitario se tienen en cuenta desde el inicio.
                </li>
                <li class="flex gap-3">
                  <span class="mt-1 h-2 w-2 shrink-0 rounded-full bg-emerald-300" />
                  Los gastos de transporte y gestión se comparten entre compradores del mismo contenedor.
                </li>
              </ul>
            </div>
          </article>
        </div>

        <div
          class="mt-6 rounded-[1.75rem] border border-amber-300/20 bg-amber-300/10 p-5 text-center text-sm font-semibold leading-relaxed text-amber-100 sm:p-6"
        >
          La diferencia no es solo pagar menos: es saber qué estás comprando, qué documentos trae y
          cuánto cuesta ponerlo realmente en España.
        </div>
      </div>
    </section>

    <!-- Confianza -->
    <section id="confianza" class="bg-[#07162b] py-20 sm:py-24">
      <div class="mx-auto max-w-6xl px-4 sm:px-6">
        <div class="grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <blockquote
            class="relative rounded-3xl border border-sky-300/15 bg-slate-950/35 p-8 shadow-2xl shadow-black/20 backdrop-blur-sm sm:p-10"
          >
            <span class="text-6xl leading-none text-amber-200" aria-hidden="true">
              “
            </span>
            <p class="mt-2 text-xl leading-relaxed text-slate-200 sm:text-2xl">
              Somos el punto de encuentro entre compradores particulares y fábricas chinas
              verificadas, gestionando cada paso: validación de producto, consolidación del
              contenedor y despacho en destino.
            </p>
            <footer class="mt-6 text-sm font-medium text-slate-400">— {{ appName }}</footer>
          </blockquote>

          <div class="space-y-4">
            <div class="rounded-2xl border border-dashed border-sky-300/20 bg-slate-950/25 p-6">
              <p class="text-sm font-semibold text-white">Testimonios</p>
              <p class="mt-2 text-sm leading-relaxed text-slate-400">
                Publicaremos opiniones reales cuando se completen los primeros grupos. Sin
                reseñas inventadas: solo experiencias verificables.
              </p>
            </div>
            <div class="grid grid-cols-2 gap-4">
              <div class="rounded-2xl border border-sky-300/15 bg-slate-950/30 p-5 text-center">
                <p class="text-3xl font-bold text-slate-500">—</p>
                <p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                  Grupos completados
                </p>
              </div>
              <div class="rounded-2xl border border-sky-300/15 bg-slate-950/30 p-5 text-center">
                <p class="text-3xl font-bold text-slate-500">—</p>
                <p class="mt-1 text-xs font-medium uppercase tracking-wide text-slate-400">
                  Unidades validadas
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- CTA final -->
    <section id="cta" class="bg-slate-950 py-20 text-white">
      <div class="mx-auto max-w-3xl px-4 text-center sm:px-6">
        <h2 class="text-3xl font-bold leading-tight sm:text-4xl">
          ¿Buscas un producto y no sabes cómo importarlo sin arriesgarte?
        </h2>
        <p class="mt-5 text-lg leading-relaxed text-slate-300">
          Cuéntanos qué quieres traer y te decimos si ya hay un grupo abierto — o si podemos abrir
          uno contigo como primer comprador.
        </p>
        <RouterLink
          to="/my-campaigns/create"
          class="mt-8 inline-flex items-center justify-center rounded-xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-900 shadow-lg shadow-amber-400/20 transition hover:bg-amber-300"
        >
          Proponer un producto
        </RouterLink>
      </div>
    </section>

    <!-- Footer -->
    <footer class="border-t border-sky-300/15 bg-[#061326] py-10">
      <div
        class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 text-sm text-slate-400 sm:flex-row sm:px-6"
      >
        <p>© {{ new Date().getFullYear() }} {{ appName }}. Compras conjuntas desde China a España.</p>
        <div class="flex gap-6">
          <RouterLink to="/campaigns" class="transition hover:text-white">
            Proyectos
          </RouterLink>
          <RouterLink to="/login" class="transition hover:text-white">Entrar</RouterLink>
          <RouterLink to="/register" class="transition hover:text-white">Registro</RouterLink>
        </div>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.landing-hero-orbit {
  animation: hero-orbit 18s ease-in-out infinite alternate;
  object-position: center center;
  transform: translate3d(-1%, 0, 0) scale(1.03) rotate(-0.25deg);
  transform-origin: center center;
  will-change: transform;
}

.landing-cargo-boat {
  --ship-rotation: 6deg;
  transform: translate(-50%, -58%);
  transition:
    left 900ms cubic-bezier(0.22, 1, 0.36, 1),
    top 900ms cubic-bezier(0.22, 1, 0.36, 1);
  will-change: left, top;
}

.landing-cargo-boat-image {
  animation: cargo-boat-bob 4.2s ease-in-out infinite alternate;
  transform-origin: center center;
  will-change: transform;
}

.landing-sea-point {
  position: absolute;
  height: 1rem;
  width: 1rem;
  border: 2px solid rgba(255, 255, 255, 0.9);
  border-radius: 9999px;
  background: #fbbf24;
  box-shadow:
    0 0 0 0 rgba(251, 191, 36, 0.45),
    0 0 18px rgba(251, 191, 36, 0.75);
  cursor: pointer;
  pointer-events: auto;
  animation: sea-point-pulse 2.4s ease-out infinite;
  transform: translate(-50%, -50%);
  transition:
    background-color 160ms ease,
    box-shadow 160ms ease,
    transform 160ms ease;
}

.landing-sea-point:hover,
.landing-sea-point-active {
  background: #10b981;
  box-shadow:
    0 0 0 6px rgba(16, 185, 129, 0.16),
    0 0 20px rgba(16, 185, 129, 0.8);
  transform: translate(-50%, -50%) scale(1.25);
}

.landing-moto-stage::before {
  content: '';
  position: absolute;
  inset: 18%;
  border-radius: 9999px;
  background: radial-gradient(circle, rgba(16, 185, 129, 0.22), transparent 68%);
  filter: blur(18px);
  animation: moto-glow 3.8s ease-in-out infinite alternate;
}

.landing-moto-image {
  animation: moto-float 4.6s ease-in-out infinite alternate;
  transform-origin: center bottom;
  will-change: transform;
}

@keyframes hero-orbit {
  from {
    transform: translate3d(-1%, 0, 0) scale(1.03) rotate(-0.25deg);
  }

  to {
    transform: translate3d(1%, 0, 0) scale(1.03) rotate(0.25deg);
  }
}

@keyframes sea-point-pulse {
  0% {
    box-shadow:
      0 0 0 0 rgba(251, 191, 36, 0.45),
      0 0 18px rgba(251, 191, 36, 0.75);
  }

  70% {
    box-shadow:
      0 0 0 14px rgba(251, 191, 36, 0),
      0 0 18px rgba(251, 191, 36, 0.75);
  }

  100% {
    box-shadow:
      0 0 0 0 rgba(251, 191, 36, 0),
      0 0 18px rgba(251, 191, 36, 0.75);
  }
}

@keyframes moto-float {
  from {
    transform: translate3d(-0.35rem, 0.25rem, 0) rotate(-1.5deg);
  }

  to {
    transform: translate3d(0.35rem, -0.35rem, 0) rotate(1.25deg);
  }
}

@keyframes moto-glow {
  from {
    opacity: 0.55;
    transform: scale(0.92);
  }

  to {
    opacity: 1;
    transform: scale(1.08);
  }
}

@keyframes cargo-boat-bob {
  from {
    transform: translate3d(-0.25rem, 0.12rem, 0) rotate(calc(var(--ship-rotation) - 1deg));
  }

  to {
    transform: translate3d(0.25rem, -0.12rem, 0) rotate(calc(var(--ship-rotation) + 1deg));
  }
}

@media (max-width: 640px) {
  .landing-hero-orbit {
    object-position: 55% bottom;
    transform: translate3d(-1%, 0, 0) scale(1.08) rotate(-0.25deg);
  }

  .landing-cargo-boat-image {
    width: 5rem;
  }

  .landing-map-points {
    opacity: 0.85;
  }

  @keyframes hero-orbit {
    from {
      transform: translate3d(-1%, 0, 0) scale(1.08) rotate(-0.25deg);
    }

    to {
      transform: translate3d(1%, 0, 0) scale(1.08) rotate(0.25deg);
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .landing-hero-orbit {
    animation: none;
    transform: scale(1.02);
  }

  .landing-cargo-boat {
    transition: none;
  }

  .landing-cargo-boat-image {
    animation: none;
    transform: rotate(var(--ship-rotation));
  }

  .landing-sea-point {
    animation: none;
  }

  .landing-moto-stage::before,
  .landing-moto-image {
    animation: none;
  }
}
</style>
