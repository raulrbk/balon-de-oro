import { expect, test } from 'vitest'
import { frame } from './framing'

const inside = ({ x, y, size }: ReturnType<typeof frame>, width: number, height: number) =>
  x >= 0 && y >= 0 && x + size <= width && y + size <= height

test('sin saber dónde está la persona, coge el centro por arriba', () => {
  expect(frame(800, 600)).toEqual({ x: 100, y: 0, size: 600 })
  expect(frame(600, 1000)).toEqual({ x: 0, y: 60, size: 600 })
})

test('con una cara lejana, se acerca y la deja centrada', () => {
  const face = { x: 480, y: 200, width: 40, height: 40 }
  const result = frame(1000, 800, face)
  expect(result.size).toBe(100)
  expect(result.x + result.size / 2).toBe(500)
  expect(inside(result, 1000, 800)).toBe(true)
})

test('con una cara muy cercana, usa toda la foto y la sigue centrando', () => {
  const face = { x: 300, y: 60, width: 400, height: 400 }
  const result = frame(1000, 600, face)
  expect(result.size).toBe(600)
  expect(result.x + result.size / 2).toBe(500)
  expect(inside(result, 1000, 600)).toBe(true)
})

test('una cara en la esquina no saca el encuadre de la foto', () => {
  const result = frame(1000, 800, { x: 0, y: 0, width: 100, height: 100 })
  expect(inside(result, 1000, 800)).toBe(true)
})
