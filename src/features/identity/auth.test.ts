import { beforeEach, expect, test, vi } from 'vitest'
import { SESSION_STORAGE_KEY, type AppClient } from '../../shared/lib/supabase'
import { createAuth } from './auth'
import { toProblem } from './problems'

interface FakeUser {
  id: string
  email: string
  user_metadata?: { full_name: string }
}
type Listener = (event: string, session: { user: FakeUser } | null) => void

const dani: FakeUser = { id: 'u1', email: 'dani@example.com' }

/** Cliente de mentira: permite lanzar los avisos de sesión a mano */
function fakeClient() {
  let emit: Listener = () => {}
  const auth = {
    onAuthStateChange: vi.fn((listener: Listener) => {
      emit = listener
    }),
    signOut: vi.fn(() => Promise.resolve({ error: null })),
    signInWithOAuth: vi.fn(() => Promise.resolve({ error: null })),
  }
  return {
    client: { auth } as unknown as AppClient,
    auth,
    emit: (...args: Parameters<Listener>) => emit(...args),
  }
}

const storeSession = (user: FakeUser) =>
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user }))

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
})

test('sin sesión guardada, empieza fuera', () => {
  expect(createAuth(fakeClient().client).getState()).toEqual({ status: 'signedOut' })
})

test('con sesión guardada, empieza dentro sin esperar a la red', () => {
  storeSession(dani)
  expect(createAuth(fakeClient().client).getState()).toEqual({
    status: 'signedIn',
    userId: 'u1',
    email: 'dani@example.com',
  })
})

test('con Google se conoce también el nombre', () => {
  storeSession({ ...dani, user_metadata: { full_name: 'Dani Ruiz' } })
  expect(createAuth(fakeClient().client).getState()).toMatchObject({ name: 'Dani Ruiz' })
})

test('una sesión guardada ilegible cuenta como no tener sesión', () => {
  localStorage.setItem(SESSION_STORAGE_KEY, '{roto')
  expect(createAuth(fakeClient().client).getState()).toEqual({ status: 'signedOut' })
})

test('al volver de Google espera a que se canjee el código', () => {
  history.replaceState(null, '', '/entrar?code=abc')
  const { client, emit } = fakeClient()
  const auth = createAuth(client)
  expect(auth.getState()).toEqual({ status: 'loading' })

  emit('INITIAL_SESSION', { user: dani })
  expect(auth.getState()).toEqual({ status: 'signedIn', userId: 'u1', email: 'dani@example.com' })
})

test('si no se puede canjear el código de Google, lo dice y limpia la dirección', () => {
  history.replaceState(null, '', '/entrar?code=abc')
  const { client, emit } = fakeClient()
  const auth = createAuth(client)
  emit('INITIAL_SESSION', null)

  expect(auth.getState()).toEqual({ status: 'signedOut', problem: 'googleFailed' })
  expect(location.pathname + location.search).toBe('/entrar')
})

test.each([
  ['access_denied', 'googleCancelled'],
  ['server_error', 'googleFailed'],
])('si Google vuelve con el error %s, lo dice y limpia la dirección', (error, problem) => {
  history.replaceState(null, '', `/entrar?error=${error}&error_description=x#error=${error}&sb=`)
  const { client, emit } = fakeClient()
  const auth = createAuth(client)
  expect(location.href).toBe(`${location.origin}/entrar`)

  // El aviso inicial de Supabase no debe borrar el mensaje
  emit('INITIAL_SESSION', null)
  expect(auth.getState()).toEqual({ status: 'signedOut', problem })
})

test('Google vuelve siempre a la pantalla de entrar y deja elegir cuenta', async () => {
  const { client, auth: supabaseAuth } = fakeClient()
  expect(await createAuth(client).signInWithGoogle()).toBeNull()

  expect(supabaseAuth.signInWithOAuth).toHaveBeenCalledWith({
    provider: 'google',
    options: {
      redirectTo: `${location.origin}/entrar`,
      queryParams: { prompt: 'select_account' },
    },
  })
})

test('sin red no se va a Google, que enseñaría un error del navegador', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  const { client, auth: supabaseAuth } = fakeClient()

  expect(await createAuth(client).signInWithGoogle()).toBe('offline')
  expect(supabaseAuth.signInWithOAuth).not.toHaveBeenCalled()
  vi.restoreAllMocks()
})

test('avisa a quien escucha cuando cambia la sesión', () => {
  const { client, emit } = fakeClient()
  const auth = createAuth(client)
  const listener = vi.fn()
  const stop = auth.subscribe(listener)

  emit('SIGNED_IN', { user: dani })
  expect(listener).toHaveBeenCalledTimes(1)

  stop()
  emit('SIGNED_OUT', null)
  expect(listener).toHaveBeenCalledTimes(1)
})

test('sin red y con el token caducado sigue dentro, porque la sesión continúa guardada', () => {
  storeSession(dani)
  const { client, emit } = fakeClient()
  const auth = createAuth(client)

  // Supabase avisa así cuando no puede renovar el token por falta de red
  emit('INITIAL_SESSION', null)
  expect(auth.getState()).toEqual({ status: 'signedIn', userId: 'u1', email: 'dani@example.com' })
})

test('cerrar sesión solo afecta a este dispositivo y queda marcado como voluntario', async () => {
  storeSession(dani)
  const { client, auth: supabaseAuth, emit } = fakeClient()
  const auth = createAuth(client)

  const done = auth.signOut()
  localStorage.clear()
  emit('SIGNED_OUT', null)
  await done

  expect(supabaseAuth.signOut).toHaveBeenCalledWith({ scope: 'local' })
  expect(auth.getState()).toEqual({ status: 'signedOut', byUser: true })
})

test.each([
  [{ code: 'otp_expired', status: 403 }, 'wrongCode'],
  [{ code: 'over_email_send_rate_limit', status: 429 }, 'tooMany'],
  [{ code: 'over_request_rate_limit', status: 429 }, 'tooMany'],
  [{ code: 'email_address_invalid', status: 400 }, 'invalidEmail'],
  [{ code: 'validation_failed', status: 400 }, 'invalidEmail'],
  [{ name: 'AuthRetryableFetchError', status: 0 }, 'offline'],
  [{ code: 'unexpected_failure', status: 500 }, 'unknown'],
])('traduce el error de Supabase %j a %s', (error, problem) => {
  expect(toProblem(error)).toBe(problem)
})
