import type { ApiErrorResponse } from '../types/api.types'

const BASE_URL = import.meta.env.VITE_INSFORGE_URL
const API_KEY = import.meta.env.VITE_INSFORGE_API_KEY

export class ApiError extends Error {
  status: number
  data?: ApiErrorResponse

  constructor(status: number, message: string, data?: ApiErrorResponse) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

export interface ApiConfig {
  getToken: () => string | null
  onUnauthorized: () => void
  onServerError?: (error: ApiError) => void
}

let getToken: () => string | null = () => null
let onUnauthorized: () => void = () => {}
let onServerError: (error: ApiError) => void = () => {}

export function configureApi(config: ApiConfig): void {
  getToken = config.getToken
  onUnauthorized = config.onUnauthorized
  onServerError = config.onServerError ?? (() => {})
}

export interface RequestOptions {
  method?: string
  body?: unknown
  headers?: Record<string, string>
  auth?: boolean
  signal?: AbortSignal
}

function buildHeaders(options: RequestOptions, isFormData: boolean): Headers {
  const headers = new Headers(options.headers)

  if (!isFormData && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  if (API_KEY) {
    headers.set('X-API-Key', API_KEY)
  }

  if (options.auth !== false) {
    const token = getToken()
    if (token) {
      headers.set('Authorization', `Bearer ${token}`)
    }
  }

  return headers
}

async function parseError(response: Response): Promise<ApiError> {
  const data = (await response.json().catch(() => null)) as ApiErrorResponse | null
  const message = data?.message ?? `Error ${response.status}`

  return new ApiError(response.status, message, data ?? undefined)
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, signal } = options
  const isFormData = body instanceof FormData

  const response = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: buildHeaders(options, isFormData),
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  })

  if (response.status === 401) {
    onUnauthorized()
    throw await parseError(response)
  }

  if (response.status >= 500) {
    const error = await parseError(response)
    onServerError(error)
    throw error
  }

  if (!response.ok) {
    throw await parseError(response)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return (await response.json()) as T
}

export function buildQueryString(params: Record<string, string | number | boolean | undefined>): string {
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      searchParams.set(key, String(value))
    }
  }

  const query = searchParams.toString()
  return query ? `?${query}` : ''
}
