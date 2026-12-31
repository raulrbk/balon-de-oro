import { describe, expect, test } from 'vitest'
import { applyGesture, frame, leavesGap, sizeLimits, type Gesture } from './framing'

describe('encuadre automático', () => {
  test('sin saber dónde está la persona, coge el centro por arriba', () => {
    expect(frame({ width: 800, height: 600 })).toEqual({ x: 100, y: 0, size: 600 })
    expect(frame({ width: 600, height: 1000 })).toEqual({ x: 0, y: 60, size: 600 })
  })

  test('deja la frente y el pelo por debajo del cuello del peto', () => {
    const face = { x: 480, y: 300, width: 100, height: 100 }
    const { x, y, size } = frame({ width: 1000, height: 800 }, face)
    const hair = 250
    expect(size).toBe(300)
    expect(x + size / 2).toBe(530)
    expect((hair - y) / size).toBeGreaterThan(0.16)
    expect((400 - y) / size).toBeLessThan(0.9)
  })

  test('con una cara muy cercana, no esconde la barbilla', () => {
    const face = { x: 300, y: 150, width: 400, height: 400 }
    const { y, size } = frame({ width: 1000, height: 600 }, face)
    expect(size).toBe(600)
    expect((550 - y) / size).toBeLessThan(0.93)
  })

  test('si el pelo roza el borde, solo sin fondo se deja aire por arriba', () => {
    const photo = { width: 800, height: 1000 }
    const face = { x: 300, y: 100, width: 200, height: 200 }
    expect(frame(photo, face).y).toBe(0)
    expect(frame(photo, face, true).y).toBeLessThan(0)
  })

  test('una cara en la esquina no saca el encuadre de la foto', () => {
    const photo = { width: 1000, height: 800 }
    expect(leavesGap(frame(photo, { x: 0, y: 0, width: 100, height: 100 }), photo)).toBe(false)
    expect(leavesGap(frame(photo, { x: 900, y: 700, width: 100, height: 100 }), photo)).toBe(false)
  })
})

describe('a mano', () => {
  const photo = { width: 1000, height: 800 }
  const start = { x: 200, y: 100, size: 400 }
  const limits = sizeLimits(photo, start)
  const gesture = (change: Partial<Gesture>) =>
    applyGesture(
      start,
      { dx: 0, dy: 0, scale: 1, at: { x: 0.5, y: 0.5 }, ...change },
      photo,
      limits,
    )

  test('la foto sigue al dedo', () => {
    // Bajar el dedo un cuarto del hueco enseña lo que había por encima
    expect(gesture({ dy: 0.25 })).toEqual({ x: 200, y: 0, size: 400 })
    expect(gesture({ dx: -0.25 })).toEqual({ x: 300, y: 100, size: 400 })
  })

  test('se puede bajar más allá del borde, para que quepa la frente', () => {
    const result = gesture({ dy: 0.5 })
    expect(result.y).toBe(-100)
    expect(leavesGap(result, photo)).toBe(true)
  })

  test('al ampliar con dos dedos, lo que hay entre ellos no se mueve', () => {
    const at = { x: 0.25, y: 0.75 }
    const result = gesture({ scale: 2, at })
    expect(result.size).toBe(200)
    expect(result.x + at.x * result.size).toBe(start.x + at.x * start.size)
    expect(result.y + at.y * result.size).toBe(start.y + at.y * start.size)
  })

  test('la foto no se puede perder de vista ni ampliar sin fin', () => {
    expect(gesture({ dx: 50, dy: -50 })).toEqual({ x: -200, y: 600, size: 400 })
    expect(gesture({ scale: 1000 }).size).toBe(limits.min)
    expect(gesture({ scale: 0.001 }).size).toBe(limits.max)
  })
})
