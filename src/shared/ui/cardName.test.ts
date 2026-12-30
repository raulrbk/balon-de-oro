import { expect, test } from 'vitest'
import { fitName } from './cardName'

test('un nombre corto va en una línea grande', () => {
  expect(fitName('Dani')).toEqual({ lines: ['Dani'], size: 18 })
})

test('un nombre largo se reparte en dos líneas por los espacios', () => {
  expect(fitName('Alejandro Fernández')).toEqual({ lines: ['Alejandro', 'Fernández'], size: 12 })
  expect(fitName('Juan Carlos de la Fuente').lines).toEqual(['Juan Carlos', 'de la Fuente'])
})

test('lo que no cabe ni en dos líneas se corta con puntos suspensivos', () => {
  const { lines } = fitName('Maximilianooooooooooooooooooooo')
  expect(lines).toHaveLength(1)
  expect(lines[0]).toMatch(/^Maximiliano+…$/)
  expect(lines[0]!.length).toBeLessThanOrEqual(15)
})
