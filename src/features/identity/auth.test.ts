import type { SupabaseClient } from '@supabase/supabase-js'
import { beforeEach, expect, test, vi } from 'vitest'
import { SESSION_STORAGE_KEY } from '../../shared/lib/supabase'
import { createAuth } from './auth'
import { toProblem } from './problems'

type Listener = (event: string, session: { user: { email: string } } | null) => void

/** Cliente de mentira: permite lanzar los avisos de sesión a mano */
function fakeClient() {
  let emit: Listener = () => {}
  const auth = {
    onAuthStateChange: vi.fn((listener: Listener) => {
      emit = listener
    }),
    signOut: vi.fn(() => Promise.resolve({ error: null })),
  }
  return {
    client: { auth } as unknown as SupabaseClient,
    auth,
    emit: (...args: Parameters<Listener>) => emit(...args),
  }
}

const storeSession = (email: string) =>
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ user: { email } }))

beforeEach(() => {
  localStorage.clear()
  history.replaceState(null, '', '/')
})

test('sin sesión guardada, empieza fuera', () => {
  expect(createAuth(fakeClient().client).getState()).toEqual({ status: 'signedOut' })
})

test('con sesión guardada, empieza dentro sin esperar a la red', () => {
  storeSession('dani@example.com')
  expect(createAuth(fakeClient().client).getState()).toEqual({
    status: 'signedIn',
    email: 'dani@example.com',
  })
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

  emit('INITIAL_SESSION', { user: { email: 'dani@example.com' } })
  expect(auth.getState()).toEqual({ status: 'signedIn', email: 'dani@example.com' })
})

test('avisa a quien escucha cuando cambia la sesión', () => {
  const { client, emit } = fakeClient()
  const auth = createAuth(client)
  const listener = vi.fn()
  const stop = auth.subscribe(listener)

  emit('SIGNED_IN', { user: { email: 'dani@example.com' } })
  expect(listener).toHaveBeenCalledTimes(1)

  stop()
  emit('SIGNED_OUT', null)
  expect(listener).toHaveBeenCalledTimes(1)
})

test('sin red y con el token caducado sigue dentro, porque la sesión continúa guardada', () => {
  storeSession('dani@example.com')
  const { client, emit } = fakeClient()
  const auth = createAuth(client)

  // Supabase avisa así cuando no puede renovar el token por falta de red
  emit('INITIAL_SESSION', null)
  expect(auth.getState()).toEqual({ status: 'signedIn', email: 'dani@example.com' })
})

test('cerrar sesión solo afecta a este dispositivo y queda marcado como voluntario', async () => {
  storeSession('dani@example.com')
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
