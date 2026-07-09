const OAUTH_REDIRECT_KEY = 'importalia_oauth_redirect'

export function getAppOrigin(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin
  }

  const fromEnv = import.meta.env.VITE_APP_URL
  if (fromEnv) {
    return fromEnv.replace(/\/$/, '')
  }

  return 'http://localhost:5173'
}

export function getOAuthCallbackUrl(): string {
  return `${getAppOrigin()}/auth/callback`
}

export function saveOAuthRedirect(path: string): void {
  sessionStorage.setItem(OAUTH_REDIRECT_KEY, path)
}

export function consumeOAuthRedirect(): string {
  const fallback = '/campaigns'
  const saved = sessionStorage.getItem(OAUTH_REDIRECT_KEY)
  sessionStorage.removeItem(OAUTH_REDIRECT_KEY)
  return saved && saved.startsWith('/') ? saved : fallback
}
