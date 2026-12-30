import { encodePhoto, type Render } from './encodePhoto'
import { frame, type Square } from './framing'

/** Más grande no se nota en la carta, y en un móvil antiguo podría agotar la memoria */
const WORKING_SIZE = 1024

export interface PreparedPhoto {
  /** La foto encuadrada, con su fondo */
  full: Blob
}

function createCanvas(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(width)
  canvas.height = Math.round(height)
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Este navegador no deja dibujar')
  return { canvas, context }
}

async function load(file: Blob): Promise<HTMLCanvasElement> {
  // `Image` y no `createImageBitmap`: respeta en todos los móviles el giro con que se hizo la foto
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    const scale = Math.min(1, WORKING_SIZE / Math.max(width, height))
    const { canvas, context } = createCanvas(width * scale, height * scale)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

function crop(source: CanvasImageSource, { x, y, size }: Square, side: number) {
  const { canvas, context } = createCanvas(side, side)
  context.imageSmoothingQuality = 'high'
  context.drawImage(source, x, y, size, size, 0, 0, side, side)
  return canvas
}

const renderFrom =
  (source: HTMLCanvasElement): Render =>
  (size, type, quality) =>
    new Promise((resolve, reject) => {
      const whole = { x: 0, y: 0, size: source.width }
      crop(source, whole, size).toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error('No se ha podido convertir'))),
        type,
        quality,
      )
    })

/**
 * Encuadra y reduce la foto en el propio móvil. Al volver a dibujarla se pierden sus datos ocultos,
 * como el lugar donde se hizo. Falla si el archivo no es una imagen.
 */
export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const source = await load(file)
  const framed = crop(source, frame(source.width, source.height), 600)
  return { full: await encodePhoto(renderFrom(framed), false) }
}
