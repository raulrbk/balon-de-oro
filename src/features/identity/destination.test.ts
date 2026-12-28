import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { clearDestination, readDestination, saveDestination } from './destination'

beforeEach(() => localStorage.clear())
afterEach(() => vi.useRealTimers())

test('recuerda una ruta de la app con sus parámetros', () => {
  saveDestination('/unirse/abc?origen=whatsapp#equipo')
  expect(readDestination()).toBe('/unirse/abc?origen=whatsapp#equipo')
})

test('sin destino guardado se va a la portada', () => {
  expect(readDestination()).toBe('/')
})

test('caduca al cabo de una hora, como el código', () => {
  vi.useFakeTimers()
  saveDestination('/unirse/abc')

  vi.advanceTimersByTime(59 * 60_000)
  expect(readDestination()).toBe('/unirse/abc')

  vi.advanceTimersByTime(2 * 60_000)
  expect(readDestination()).toBe('/')
})

test('un destino guardado ilegible se ignora', () => {
  localStorage.setItem('balon-de-oro-destino', '{roto')
  expect(readDestination()).toBe('/')
})

test('olvida el destino al borrarlo', () => {
  saveDestination('/unirse/abc')
  clearDestination()
  expect(readDestination()).toBe('/')
})

test.each([
  'https://malo.example',
  '//malo.example',
  '/\\malo.example',
  '/\t/malo.example',
  '/..//malo.example',
  '//',
  'javascript:alert(1)',
  'unirse/abc',
  '',
])('ignora un destino que no es una ruta de la app: %j', (path) => {
  saveDestination(path)
  expect(readDestination()).toBe('/')
})

test.each(['/entrar', '/entrar?x=1', '/entrar/'])(
  'no vuelve a la pantalla de entrar: %s',
  (path) => {
    saveDestination(path)
    expect(readDestination()).toBe('/')
  },
)
