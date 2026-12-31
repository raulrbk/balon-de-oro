import { expect, test } from 'vitest'
import { personBox, softEdge } from './mask'

test('encuentra dónde está la persona', () => {
  // 4 × 3: la persona ocupa las dos columnas del centro, desde la segunda fila
  const mask = [0, 0, 0, 0, 0, 0.9, 0.8, 0, 0, 0.9, 0.9, 0.2]
  expect(personBox(mask, 4)).toEqual({ x: 1, y: 1, width: 2, height: 2 })
})

test('si no hay nadie, lo dice', () => {
  expect(personBox([0, 0.1, 0.3, 0], 2)).toBeUndefined()
})

test('el borde es suave: ni escalones ni restos del fondo', () => {
  expect(softEdge(0.2)).toBe(0)
  expect(softEdge(0.55)).toBeCloseTo(0.5)
  expect(softEdge(0.9)).toBe(1)
})
