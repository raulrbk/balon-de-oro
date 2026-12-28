import { expect, test } from 'vitest'
import { shouldRetry } from './queryClient'

test('repite un par de veces si falla la red', () => {
  const offline = { message: 'TypeError: Failed to fetch', code: '' }
  expect(shouldRetry(0, offline)).toBe(true)
  expect(shouldRetry(2, offline)).toBe(false)
})

test('no repite lo que la base de datos ha rechazado: la respuesta sería la misma', () => {
  expect(shouldRetry(0, { message: 'permission denied', code: '42501' })).toBe(false)
  expect(shouldRetry(0, { message: 'invite_invalid', code: 'P0001' })).toBe(false)
})
