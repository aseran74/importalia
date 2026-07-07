const eurFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const cnyFormatter = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'CNY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function useCurrencyFormat() {
  function formatEur(amount: number): string {
    return eurFormatter.format(amount).replace('€', '').trim() + ' €'
  }

  function formatCny(amount: number): string {
    return cnyFormatter.format(amount)
  }

  return { formatEur, formatCny }
}
