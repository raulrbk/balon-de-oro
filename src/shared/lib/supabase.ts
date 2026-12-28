import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './database.types'

/** Cliente que conoce las tablas y funciones de la base de datos */
export type AppClient = SupabaseClient<Database>

/** Donde el navegador guarda la sesión. Fija, para que no dependa de la dirección de Supabase */
export const SESSION_STORAGE_KEY = 'balon-de-oro-sesion'

interface SupabaseEnv {
  VITE_SUPABASE_URL?: string
  VITE_SUPABASE_PUBLISHABLE_KEY?: string
}

export function createSupabaseClient(env: SupabaseEnv): AppClient {
  const url = env.VITE_SUPABASE_URL
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url) throw new Error('Falta VITE_SUPABASE_URL. Mira .env.example')
  if (!key) throw new Error('Falta VITE_SUPABASE_PUBLISHABLE_KEY. Mira .env.example')
  if (key.startsWith('sb_secret_')) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY contiene una clave secreta. Usa la pública')
  }

  return createClient<Database>(url, key, {
    auth: {
      // PKCE: de Google vuelve un código de un solo uso, no los tokens de la sesión
      flowType: 'pkce',
      storageKey: SESSION_STORAGE_KEY,
    },
  })
}
