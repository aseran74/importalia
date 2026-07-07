import { insforge } from './insforge.client'
import { assertNoError, mapProfile } from './db.utils'
import {
  getOAuthCallbackUrl,
  saveOAuthRedirect,
} from '@/features/auth/utils/auth.utils'
import type { User } from '../types/user.types'

export interface RegisterDTO {
  email: string
  password: string
  name: string
}

export interface AuthSession {
  user: User
  accessToken: string | null
  requireEmailVerification: boolean
}

async function ensureProfile(
  userId: string,
  name: string,
  avatar?: string | null,
): Promise<void> {
  const existing = await insforge.database
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle()

  if (existing.data) {
    if (avatar) {
      await insforge.database.from('profiles').update({ avatar }).eq('id', userId)
    }
    return
  }

  const { error } = await insforge.database.from('profiles').insert([
    {
      id: userId,
      name,
      avatar: avatar ?? null,
      roles: ['buyer', 'organizer'],
    },
  ])

  if (error) {
    throw new Error(error.message ?? 'No se pudo crear el perfil')
  }
}

async function loadUser(userId: string, email: string): Promise<User> {
  const { data, error } = await insforge.database
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single()

  if (error || !data) {
    throw new Error(error?.message ?? 'Perfil no encontrado')
  }

  return mapProfile(data, email)
}

export const authService = {
  async login(email: string, password: string): Promise<AuthSession> {
    const { data, error } = await insforge.auth.signInWithPassword({
      email,
      password,
    })

    if (error || !data?.user) {
      throw new Error(error?.message ?? 'Credenciales inválidas')
    }

    await ensureProfile(
      data.user.id,
      data.user.profile?.name ?? email,
      data.user.profile?.avatar_url,
    )

    return {
      user: await loadUser(data.user.id, data.user.email),
      accessToken: data.accessToken,
      requireEmailVerification: false,
    }
  },

  async register(dto: RegisterDTO): Promise<AuthSession> {
    const { data, error } = await insforge.auth.signUp({
      email: dto.email,
      password: dto.password,
      name: dto.name,
    })

    if (error) {
      throw new Error(error.message ?? 'No se pudo registrar el usuario')
    }

    if (data?.user) {
      await ensureProfile(data.user.id, dto.name)
    }

    return {
      user: data?.user
        ? await loadUser(data.user.id, data.user.email)
        : {
            id: '',
            email: dto.email,
            name: dto.name,
            roles: ['buyer', 'organizer'],
            addresses: [],
            totalOrders: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
      accessToken: data?.accessToken ?? null,
      requireEmailVerification: Boolean(data?.requireEmailVerification),
    }
  },

  async loginWithGoogle(redirectAfterAuth = '/campaigns'): Promise<void> {
    saveOAuthRedirect(redirectAfterAuth)

    const { error } = await insforge.auth.signInWithOAuth('google', {
      redirectTo: getOAuthCallbackUrl(),
      additionalParams: { prompt: 'select_account' },
    })

    if (error) {
      throw new Error(error.message ?? 'No se pudo iniciar sesión con Google')
    }
  },

  async logout(): Promise<void> {
    const { error } = await insforge.auth.signOut()
    if (error) {
      throw new Error(error.message ?? 'No se pudo cerrar sesión')
    }
  },

  async getCurrentUser(): Promise<User | null> {
    const { data, error } = await insforge.auth.getCurrentUser()

    if (error) {
      throw new Error(error.message ?? 'No se pudo obtener la sesión')
    }

    if (!data.user) {
      return null
    }

    await ensureProfile(
      data.user.id,
      data.user.profile?.name ?? data.user.email,
      data.user.profile?.avatar_url,
    )

    return loadUser(data.user.id, data.user.email)
  },

  async verifyEmail(email: string, otp: string): Promise<AuthSession> {
    const { data, error } = await insforge.auth.verifyEmail({ email, otp })

    if (error || !data?.user) {
      throw new Error(error?.message ?? 'Código de verificación inválido')
    }

    return {
      user: await loadUser(data.user.id, data.user.email),
      accessToken: data.accessToken,
      requireEmailVerification: false,
    }
  },

  async updateProfile(userId: string, data: Partial<Pick<User, 'name' | 'phone' | 'avatar'>>): Promise<User> {
    const payload: Record<string, unknown> = {}
    if (data.name !== undefined) payload.name = data.name
    if (data.phone !== undefined) payload.phone = data.phone
    if (data.avatar !== undefined) payload.avatar = data.avatar

    const result = await insforge.database
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('*')
      .single()

    const row = assertNoError(result, 'No se pudo actualizar el perfil')
    const current = await insforge.auth.getCurrentUser()
    const email = current.data.user?.email ?? ''

    return mapProfile(row, email)
  },
}
