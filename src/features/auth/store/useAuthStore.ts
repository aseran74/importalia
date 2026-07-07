import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { authService } from '@/services/auth.service'
import type { RegisterDTO } from '@/services/auth.service'
import { consumeOAuthRedirect } from '@/features/auth/utils/auth.utils'
import type { User } from '@/types/user.types'

const TOKEN_KEY = 'importalia_access_token'
const PENDING_EMAIL_KEY = 'importalia_pending_email'

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }

  return 'Ha ocurrido un error inesperado'
}

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY))
  const loading = ref(false)
  const error = ref<string | null>(null)
  const pendingEmail = ref<string | null>(localStorage.getItem(PENDING_EMAIL_KEY))
  const initialized = ref(false)

  const isAuthenticated = computed(() => user.value !== null)
  const isAdmin = computed(() => user.value?.roles.includes('admin') ?? false)
  const isOrganizer = computed(
    () =>
      user.value?.roles.includes('organizer') ||
      user.value?.roles.includes('admin') ||
      false,
  )

  function setSession(accessToken: string | null, nextUser: User | null): void {
    user.value = nextUser
    token.value = accessToken

    if (accessToken) {
      localStorage.setItem(TOKEN_KEY, accessToken)
    } else {
      localStorage.removeItem(TOKEN_KEY)
    }
  }

  function setPendingEmail(email: string | null): void {
    pendingEmail.value = email

    if (email) {
      localStorage.setItem(PENDING_EMAIL_KEY, email)
    } else {
      localStorage.removeItem(PENDING_EMAIL_KEY)
    }
  }

  async function initialize(): Promise<void> {
    if (initialized.value) {
      return
    }

    loading.value = true
    error.value = null

    try {
      const currentUser = await authService.getCurrentUser()
      user.value = currentUser
    } catch (err) {
      error.value = getErrorMessage(err)
      user.value = null
      token.value = null
      localStorage.removeItem(TOKEN_KEY)
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function login(email: string, password: string): Promise<void> {
    loading.value = true
    error.value = null

    try {
      const session = await authService.login(email, password)
      setSession(session.accessToken, session.user)
      setPendingEmail(null)
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function register(data: RegisterDTO): Promise<boolean> {
    loading.value = true
    error.value = null

    try {
      const session = await authService.register(data)

      if (session.requireEmailVerification) {
        setPendingEmail(data.email)
        setSession(null, null)
        return true
      }

      setSession(session.accessToken, session.user)
      setPendingEmail(null)
      return false
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function verifyEmail(otp: string): Promise<void> {
    if (!pendingEmail.value) {
      throw new Error('No hay un email pendiente de verificación')
    }

    loading.value = true
    error.value = null

    try {
      const session = await authService.verifyEmail(pendingEmail.value, otp)
      setSession(session.accessToken, session.user)
      setPendingEmail(null)
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  async function loginWithGoogle(redirectAfterAuth = '/campaigns'): Promise<void> {
    loading.value = true
    error.value = null

    try {
      await authService.loginWithGoogle(redirectAfterAuth)
    } catch (err) {
      error.value = getErrorMessage(err)
      loading.value = false
      throw err
    }
  }

  async function completeOAuthSession(): Promise<string> {
    loading.value = true
    error.value = null

    try {
      const currentUser = await authService.getCurrentUser()

      if (!currentUser) {
        throw new Error('No se pudo completar el inicio de sesión con Google')
      }

      user.value = currentUser
      return consumeOAuthRedirect()
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function logout(): Promise<void> {
    loading.value = true
    error.value = null

    try {
      await authService.logout()
    } catch (err) {
      error.value = getErrorMessage(err)
    } finally {
      setSession(null, null)
      loading.value = false
    }
  }

  async function updateProfile(data: Partial<Pick<User, 'name' | 'phone' | 'avatar'>>): Promise<void> {
    if (!user.value) {
      throw new Error('No hay sesión activa')
    }

    loading.value = true
    error.value = null

    try {
      user.value = await authService.updateProfile(user.value.id, data)
    } catch (err) {
      error.value = getErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  function clearError(): void {
    error.value = null
  }

  return {
    user,
    token,
    loading,
    error,
    pendingEmail,
    initialized,
    isAuthenticated,
    isAdmin,
    isOrganizer,
    initialize,
    login,
    loginWithGoogle,
    completeOAuthSession,
    register,
    verifyEmail,
    logout,
    updateProfile,
    clearError,
  }
})
