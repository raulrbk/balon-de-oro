import { expect, test } from 'vitest'
import { createSupabaseClient } from './supabase'

const env = {
  VITE_SUPABASE_URL: 'http://127.0.0.1:54321',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_prueba',
}

test('crea el cliente cuando están las dos variables', () => {
  expect(createSupabaseClient(env).auth).toBeDefined()
})

test.each(['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'] as const)(
  'dice qué variable falta: %s',
  (name) => {
    expect(() => createSupabaseClient({ ...env, [name]: '' })).toThrow(name)
  },
)

test('rechaza una clave secreta, que nunca debe llegar al navegador', () => {
  expect(() =>
    createSupabaseClient({ ...env, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_prueba' }),
  ).toThrow('secreta')
})
