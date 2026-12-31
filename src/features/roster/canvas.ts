import type { Square } from './framing'

export function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no deja dibujar')
  return { canvas, context }
}

/**
 * Copia un cuadrado de la imagen, ampliado o reducido a `side` puntos de lado. Si se sale de la
 * imagen, lo que falta queda transparente.
 */
export function crop(source: HTMLCanvasElement, { x, y, size }: Square, side: number) {
  const { canvas, context } = createCanvas(side, side)
  const scale = side / size
  context.imageSmoothingQuality = 'high'
  // Se dibuja la imagen entera desplazada: pedir un trozo que se sale falla en algunos iPhone
  context.drawImage(source, -x * scale, -y * scale, source.width * scale, source.height * scale)
  return canvas
}
