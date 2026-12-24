import type { SupabaseClient } from '@supabase/supabase-js'
import { SESSION_STORAGE_KEY } from '../../shared/lib/supabase'
import { clearPendingCode } from './pendingCode'
import { toProblem, type AuthProblem } from './problems'

export type AuthState =
  | { status: 'loading' }
  | { status: 'signedIn'; email: string }
  | { status: 'signedOut'; byUser?: true }

/** Todo lo que las pantallas pueden pedir sobre el acceso. No saben que detrás está Supabase */
export interface AuthApi {
  getState: () => AuthState
  subscribe: (listener: () => void) => () => void
  /** Las acciones devuelven el problema, o `null` si ha ido bien */
  sendCode: (email: string) => Promise<AuthProblem | null>
  verifyCode: (email: string, code: string) => Promise<AuthProblem | null>
  signOut: () => Promise<void>
}

/** Email de la sesión guardada en este dispositivo, aunque su token haya caducado */
function readStoredEmail(): string | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')
    return (stored as { user?: { email?: string } } | null)?.user?.email
  } catch {
    return undefined
  }
}

export function createAuth(client: SupabaseClient): AuthApi {
  const listeners = new Set<() => void>()
  const returningFromGoogle = new URLSearchParams(location.search).has('code')
  let signingOut = false

  // Se decide con lo guardado, sin esperar a la red: ni parpadea la pantalla de entrar ni hace
  // falta conexión. Que un token viejo no sirva para leer datos ya lo garantiza el servidor.
  const storedEmail = readStoredEmail()
  let state: AuthState = storedEmail
    ? { status: 'signedIn', email: storedEmail }
    : { status: returningFromGoogle ? 'loading' : 'signedOut' }

  const setState = (next: AuthState) => {
    state = next
    listeners.forEach((listener) => listener())
  }

  client.auth.onAuthStateChange((_event, session) => {
    // Sin red, Supabase avisa de "sin sesión" si el token ha caducado, pero la conserva guardada.
    // Solo la borra al cerrar sesión o cuando el servidor la rechaza.
    const email = session?.user.email ?? readStoredEmail()
    if (email) setState({ status: 'signedIn', email })
    else setState(signingOut ? { status: 'signedOut', byUser: true } : { status: 'signedOut' })
  })

  return {
    getState: () => state,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    sendCode: async (email) => {
      const { error } = await client.auth.signInWithOtp({ email })
      return error && toProblem(error)
    },
    verifyCode: async (email, code) => {
      const { error } = await client.auth.verifyOtp({ email, token: code, type: 'email' })
      if (!error) clearPendingCode()
      return error && toProblem(error)
    },
    signOut: async () => {
      signingOut = true
      // `local`: cerrar sesión en un móvil prestado no la cierra en el tuyo
      await client.auth.signOut({ scope: 'local' })
      signingOut = false
    },
  }
}
