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

const clamp = (value: number, max: number) => Math.max(0, Math.min(value, max))

/** Qué cuadrado de la foto va en la carta: la cara con algo de aire y los hombros */
export function frame(width: number, height: number, face?: Box): Square {
  const largest = Math.min(width, height)
  if (!face) {
    // La gente suele salir hacia arriba, así que se recorta más por abajo
    return { x: (width - largest) / 2, y: (height - largest) * 0.15, size: largest }
  }
  const size = Math.min(face.width * 2.5, largest)
  return {
    x: clamp(face.x + face.width / 2 - size / 2, width - size),
    y: clamp(face.y + face.height / 2 - size * 0.45, height - size),
    size,
  }
}
