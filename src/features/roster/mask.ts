import type { Box } from './framing'

/** A partir de aquí se da por seguro que es la persona */
const SURE = 0.6

/** La caja que contiene a la persona, en puntos de la máscara. Nada si no hay nadie */
export function personBox(mask: ArrayLike<number>, width: number): Box | undefined {
  let left = width
  let right = -1
  let top = Infinity
  let bottom = -1
  for (let i = 0; i < mask.length; i++) {
    if (mask[i]! < SURE) continue
    const x = i % width
    const y = Math.floor(i / width)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  if (right < 0) return undefined
  return { x: left, y: top, width: right - left + 1, height: bottom - top + 1 }
}

/** De "cuánto parece persona" a "cuánto se ve", con una curva suave entre 0,35 y 0,75 */
export function softEdge(confidence: number): number {
  const t = Math.max(0, Math.min(1, (confidence - 0.35) / 0.4))
  return t * t * (3 - 2 * t)
}
