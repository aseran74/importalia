import { computed, onUnmounted, ref } from 'vue'

interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  isExpired: boolean
  label: string
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function buildLabel(parts: Omit<CountdownParts, 'label'>): string {
  if (parts.isExpired) {
    return 'Plazo cerrado'
  }

  if (parts.days > 0) {
    return `${parts.days}d ${pad(parts.hours)}h ${pad(parts.minutes)}m`
  }

  if (parts.hours > 0) {
    return `${parts.hours}h ${pad(parts.minutes)}m ${pad(parts.seconds)}s`
  }

  return `${parts.minutes}m ${pad(parts.seconds)}s`
}

function getCountdownParts(target: Date): Omit<CountdownParts, 'label'> {
  const diff = target.getTime() - Date.now()

  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true }
  }

  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return { days, hours, minutes, seconds, isExpired: false }
}

export function useCountdown(deadline: () => Date) {
  const now = ref(Date.now())
  let intervalId: ReturnType<typeof setInterval> | null = null

  const countdown = computed<CountdownParts>(() => {
    now.value
    const parts = getCountdownParts(deadline())
    return {
      ...parts,
      label: buildLabel(parts),
    }
  })

  intervalId = setInterval(() => {
    now.value = Date.now()
  }, 1000)

  onUnmounted(() => {
    if (intervalId) {
      clearInterval(intervalId)
    }
  })

  return { countdown }
}
