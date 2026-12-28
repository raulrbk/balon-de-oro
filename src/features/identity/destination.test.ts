import { beforeEach, expect, test } from 'vitest'
import { clearDestination, readDestination, saveDestination } from './destination'

beforeEach(() => sessionStorage.clear())

test('recuerda una ruta de la app con sus parámetros', () => {
  saveDestination('/unirse/abc?origen=whatsapp#equipo')
  expect(readDestination()).toBe('/unirse/abc?origen=whatsapp#equipo')
})

test('sin destino guardado se va a la portada', () => {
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
