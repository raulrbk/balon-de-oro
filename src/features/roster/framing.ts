export interface Box {
  x: number
  y: number
  width: number
  height: number
}

export interface Square {
  x: number
  y: number
  size: number
}

export interface Size {
  width: number
  height: number
}

/** Un gesto sobre el hueco de la carta. Las medidas van de 0 a 1: 1 es el lado del hueco */
export interface Gesture {
  dx: number
  dy: number
  /** Más de 1 amplía la foto */
  scale: number
  /** El punto que se queda quieto al ampliar, como el que hay entre los dos dedos */
  at: { x: number; y: number }
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/** El cuello del peto tapa el 16 % de arriba: el pelo empieza un poco más abajo */
const HEAD_TOP = 0.2
/** La banda del peto tapa el 10 % de abajo */
const CHIN_LIMIT = 0.88

/**
 * Qué cuadrado de la foto va en la carta: la cabeza entera y los hombros. Con `airAbove` puede
 * salirse por arriba, para que quepa el pelo aunque roce el borde de la foto. Solo queda bien sin
 * fondo: con él se vería el corte.
 */
export function frame({ width, height }: Size, face?: Box, airAbove = false): Square {
  const largest = Math.min(width, height)
  if (!face) {
    // La gente suele salir hacia arriba, así que se recorta más por abajo
    return { x: (width - largest) / 2, y: (height - largest) * 0.15, size: largest }
  }
  const size = Math.min(face.width * 3, largest)
  // El detector marca de las cejas a la barbilla: la frente y el pelo ocupan media cara más
  const headTop = face.y - face.height / 2
  const chin = face.y + face.height
  const y = Math.max(headTop - size * HEAD_TOP, chin - size * CHIN_LIMIT)
  return {
    x: clamp(face.x + face.width / 2 - size / 2, 0, width - size),
    y: clamp(y, airAbove ? -size * HEAD_TOP : 0, height - size),
    size,
  }
}

/** Cuánto se puede acercar y alejar la foto */
export function sizeLimits(photo: Size, start: Square) {
  return { min: start.size / 3, max: Math.max(photo.width, photo.height) * 1.25 }
}

/** El encuadre después de un gesto. El centro del hueco nunca sale de la foto: no se puede perder */
export function applyGesture(
  square: Square,
  { dx, dy, scale, at }: Gesture,
  photo: Size,
  limits: { min: number; max: number },
): Square {
  const size = clamp(square.size / scale, limits.min, limits.max)
  const x = square.x + at.x * square.size - (at.x + dx) * size
  const y = square.y + at.y * square.size - (at.y + dy) * size
  return {
    x: clamp(x, -size / 2, photo.width - size / 2),
    y: clamp(y, -size / 2, photo.height - size / 2),
    size,
  }
}

/** ¿Queda algún borde de la foto a la vista? */
export function leavesGap({ x, y, size }: Square, { width, height }: Size): boolean {
  const slack = 0.5
  return x < -slack || y < -slack || x + size > width + slack || y + size > height + slack
}
