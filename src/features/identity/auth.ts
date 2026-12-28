import { SESSION_STORAGE_KEY, type AppClient } from '../../shared/lib/supabase'
import { clearPendingCode } from './pendingCode'
import { toProblem, type AuthProblem } from './problems'

export interface Person {
  userId: string
  email: string
  /** El de la cuenta de Google. Quien entra con código no lo tiene */
  name?: string
}

export type AuthState =
  | { status: 'loading' }
  | ({ status: 'signedIn' } & Person)
  | { status: 'signedOut'; byUser?: true; problem?: AuthProblem }

/** Todo lo que las pantallas pueden pedir sobre el acceso. No saben que detrás está Supabase */
export interface AuthApi {
  getState: () => AuthState
  subscribe: (listener: () => void) => () => void
  /** Las acciones devuelven el problema, o `null` si ha ido bien */
  sendCode: (email: string) => Promise<AuthProblem | null>
  verifyCode: (email: string, code: string) => Promise<AuthProblem | null>
  /** Si va bien, el navegador sale hacia Google */
  signInWithGoogle: () => Promise<AuthProblem | null>
  signOut: () => Promise<void>
}

interface SessionUser {
  id: string
  email?: string
  user_metadata?: { full_name?: unknown }
}

function toPerson(user: SessionUser | undefined): Person | undefined {
  if (!user?.id || !user.email) return undefined
  const name = user.user_metadata?.full_name
  return { userId: user.id, email: user.email, ...(typeof name === 'string' && { name }) }
}

/** Quién tiene la sesión guardada en este dispositivo, aunque su token haya caducado */
function readStoredPerson(): Person | undefined {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) ?? 'null')
    return toPerson((stored as { user?: SessionUser } | null)?.user)
  } catch {
    return undefined
  }
}

/** Si se vuelve de Google con un error, lo traduce y lo quita de la dirección */
function takeGoogleProblem(): AuthProblem | undefined {
  const error = new URLSearchParams(location.search).get('error')
  if (!error) return undefined
  history.replaceState(history.state, '', location.pathname)
  return error === 'access_denied' ? 'googleCancelled' : 'googleFailed'
}

export function createAuth(client: AppClient): AuthApi {
  const listeners = new Set<() => void>()
  const returningFromGoogle = new URLSearchParams(location.search).has('code')
  let problem = takeGoogleProblem()
  let signingOut = false

  // Se decide con lo guardado, sin esperar a la red: ni parpadea la pantalla de entrar ni hace
  // falta conexión. Que un token viejo no sirva para leer datos ya lo garantiza el servidor.
  const stored = readStoredPerson()
  let state: AuthState = stored
    ? { status: 'signedIn', ...stored }
    : returningFromGoogle
      ? { status: 'loading' }
      : { status: 'signedOut', problem }

  const setState = (next: AuthState) => {
    state = next
    listeners.forEach((listener) => listener())
  }

  client.auth.onAuthStateChange((event, session) => {
    // Sin red, Supabase avisa de "sin sesión" si el token ha caducado, pero la conserva guardada.
    // Solo la borra al cerrar sesión o cuando el servidor la rechaza.
    const person = toPerson(session?.user) ?? readStoredPerson()
    if (person) {
      problem = undefined
      return setState({ status: 'signedIn', ...person })
    }
    if (event === 'INITIAL_SESSION' && returningFromGoogle) {
      problem = 'googleFailed'
      history.replaceState(history.state, '', location.pathname)
    }
    setState(signingOut ? { status: 'signedOut', byUser: true } : { status: 'signedOut', problem })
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
    signInWithGoogle: async () => {
      if (!navigator.onLine) return 'offline'
      const { error } = await client.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${location.origin}/entrar`,
          // En un móvil con varias cuentas, deja elegir en lugar de usar la última
          queryParams: { prompt: 'select_account' },
        },
      })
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
