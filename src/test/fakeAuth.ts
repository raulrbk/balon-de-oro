import { vi } from 'vitest'
import type { AuthApi, AuthState } from '../features/identity/auth'

/** Acceso de mentira para probar pantallas sin red. `set` simula un cambio de sesión */
export function fakeAuth(initial: AuthState) {
  let state = initial
  const listeners = new Set<() => void>()
  const set = (next: AuthState) => {
    state = next
    listeners.forEach((listener) => listener())
  }

  const auth = {
    getState: () => state,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    sendCode: vi.fn<AuthApi['sendCode']>(() => Promise.resolve(null)),
    verifyCode: vi.fn<AuthApi['verifyCode']>(() => Promise.resolve(null)),
    signInWithGoogle: vi.fn<AuthApi['signInWithGoogle']>(() => Promise.resolve(null)),
    signOut: vi.fn(() => {
      set({ status: 'signedOut', byUser: true })
      return Promise.resolve()
    }),
  } satisfies AuthApi

  return { auth, set }
}
