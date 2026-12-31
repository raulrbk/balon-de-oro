import type { Square } from './framing'

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no deja dibujar')
  return { canvas, context }
}

/** Copia un cuadrado de la imagen, ampliado o reducido a `side` puntos de lado */
export function crop(source: CanvasImageSource, { x, y, size }: Square, side: number) {
  const { canvas, context } = createCanvas(side, side)
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, x, y, size, size, 0, 0, side, side)
  return canvas
}
