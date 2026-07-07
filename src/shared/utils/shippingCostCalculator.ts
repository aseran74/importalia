/** Coste puerta a puerta Shanghai–España (actualizar con cotización real del transitario). */
export const COSTE_CONTENEDOR_COMPLETO_EUR = 4500

/** Los costes fijos (aduanas, gestión) no bajan al 50% al compartir medio contenedor. */
export const FACTOR_COSTE_MEDIO_CONTENEDOR = 0.6

export const CONTENEDOR_40HC = {
  largo_cm: 1203,
  ancho_cm: 235,
  alto_cm: 269,
  peso_max_kg: 27_600,
  peso_max_medio_kg: 13_800,
  factor_eficiencia: 0.85,
} as const

export interface ShippingCalcInput {
  largo_cm: number
  ancho_cm: number
  alto_cm: number
  peso_kg?: number | null
}

export type ShippingScenarioId = 'medio_contenedor' | 'contenedor_entero'

export interface ShippingScenarioResult {
  id: ShippingScenarioId
  label: string
  unidades: number
  costeTotalEur: number
  costePorUnidadEur: number
  limitedByWeight: boolean
  unidadesPorVolumen: number
}

export interface ShippingCalcResult {
  scenarios: ShippingScenarioResult[]
  mejorOrientacion: {
    largo_cm: number
    ancho_cm: number
    alto_cm: number
  }
  unidadesTeoricas: number
  warnings: string[]
}

function permuteDimensions(
  largo: number,
  ancho: number,
  alto: number,
): [number, number, number][] {
  return [
    [largo, ancho, alto],
    [largo, alto, ancho],
    [ancho, largo, alto],
    [ancho, alto, largo],
    [alto, largo, ancho],
    [alto, ancho, largo],
  ]
}

function unidadesPorOrientacion(
  producto: [number, number, number],
  contenedor: typeof CONTENEDOR_40HC,
): number {
  const [pl, pw, ph] = producto

  if (pl <= 0 || pw <= 0 || ph <= 0) {
    return 0
  }

  return (
    Math.floor(contenedor.largo_cm / pl) *
    Math.floor(contenedor.ancho_cm / pw) *
    Math.floor(contenedor.alto_cm / ph)
  )
}

function mejorCapacidadVolumetrica(
  largo_cm: number,
  ancho_cm: number,
  alto_cm: number,
): { unidadesTeoricas: number; orientacion: [number, number, number] } {
  let mejor = 0
  let orientacion: [number, number, number] = [largo_cm, ancho_cm, alto_cm]

  for (const perm of permuteDimensions(largo_cm, ancho_cm, alto_cm)) {
    const unidades = unidadesPorOrientacion(perm, CONTENEDOR_40HC)
    if (unidades > mejor) {
      mejor = unidades
      orientacion = perm
    }
  }

  return { unidadesTeoricas: mejor, orientacion }
}

function aplicarLimitePeso(
  unidadesVolumen: number,
  pesoMaxKg: number,
  pesoKg: number,
): { unidades: number; limitedByWeight: boolean } {
  const unidadesPorPeso = Math.floor(pesoMaxKg / pesoKg)

  if (unidadesPorPeso < unidadesVolumen) {
    return { unidades: unidadesPorPeso, limitedByWeight: true }
  }

  return { unidades: unidadesVolumen, limitedByWeight: false }
}

export function calcularCosteLogistico(input: ShippingCalcInput): ShippingCalcResult {
  const warnings: string[] = []

  const { largo_cm, ancho_cm, alto_cm, peso_kg } = input

  if (largo_cm <= 0 || ancho_cm <= 0 || alto_cm <= 0) {
    throw new Error('Las dimensiones deben ser mayores que cero')
  }

  const { unidadesTeoricas, orientacion } = mejorCapacidadVolumetrica(
    largo_cm,
    ancho_cm,
    alto_cm,
  )

  if (unidadesTeoricas === 0) {
    throw new Error('El producto no cabe en el contenedor con las dimensiones indicadas')
  }

  const unidadesCompletasVolumen = Math.floor(
    unidadesTeoricas * CONTENEDOR_40HC.factor_eficiencia,
  )
  const unidadesMedioVolumen = Math.floor(unidadesCompletasVolumen / 2)

  let unidadesCompletas = unidadesCompletasVolumen
  let unidadesMedio = unidadesMedioVolumen
  let limitedFull = false
  let limitedHalf = false

  if (peso_kg != null && peso_kg > 0) {
    const full = aplicarLimitePeso(
      unidadesCompletasVolumen,
      CONTENEDOR_40HC.peso_max_kg,
      peso_kg,
    )
    const half = aplicarLimitePeso(
      unidadesMedioVolumen,
      CONTENEDOR_40HC.peso_max_medio_kg,
      peso_kg,
    )

    unidadesCompletas = full.unidades
    unidadesMedio = half.unidades
    limitedFull = full.limitedByWeight
    limitedHalf = half.limitedByWeight

    if (limitedFull || limitedHalf) {
      warnings.push('Limitado por peso, no por volumen')
    }
  }

  if (unidadesCompletas <= 0 || unidadesMedio <= 0) {
    throw new Error('No hay capacidad viable con las dimensiones y el peso indicados')
  }

  const costeMedioContenedor = COSTE_CONTENEDOR_COMPLETO_EUR * FACTOR_COSTE_MEDIO_CONTENEDOR

  const scenarios: ShippingScenarioResult[] = [
    {
      id: 'medio_contenedor',
      label: 'Medio contenedor',
      unidades: unidadesMedio,
      unidadesPorVolumen: unidadesMedioVolumen,
      costeTotalEur: costeMedioContenedor,
      costePorUnidadEur: costeMedioContenedor / unidadesMedio,
      limitedByWeight: limitedHalf,
    },
    {
      id: 'contenedor_entero',
      label: 'Contenedor entero',
      unidades: unidadesCompletas,
      unidadesPorVolumen: unidadesCompletasVolumen,
      costeTotalEur: COSTE_CONTENEDOR_COMPLETO_EUR,
      costePorUnidadEur: COSTE_CONTENEDOR_COMPLETO_EUR / unidadesCompletas,
      limitedByWeight: limitedFull,
    },
  ]

  return {
    scenarios,
    mejorOrientacion: {
      largo_cm: orientacion[0],
      ancho_cm: orientacion[1],
      alto_cm: orientacion[2],
    },
    unidadesTeoricas,
    warnings,
  }
}
