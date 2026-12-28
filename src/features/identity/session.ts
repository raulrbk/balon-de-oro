import { createContext, useContext, useSyncExternalStore } from 'react'
import type { AuthApi } from './auth'

export const AuthContext = createContext<AuthApi | null>(null)

export function useAuth(): AuthApi {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth necesita un AuthContext por encima')
  return auth
}

export function useSession() {
  const auth = useAuth()
  return useSyncExternalStore(auth.subscribe, auth.getState)
}
