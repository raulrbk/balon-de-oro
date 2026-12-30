import { createCanvas, crop } from './canvas'
import { encodePhoto, type Render } from './encodePhoto'
import { frame } from './framing'
import type { Cutter } from './removeBackground'

/** Más grande no se nota en la carta, y en un móvil antiguo podría agotar la memoria */
const WORKING_SIZE = 1024
/** Lado de la foto encuadrada */
const SIDE = 600

/** Con mala cobertura, mejor seguir con la foto tal cual que esperar sin fin */
const CUTTER_TIMEOUT_MS = 25_000

export interface PreparedPhoto {
  /** La foto encuadrada, con su fondo */
  full: Blob
  /** Sin el fondo. `null` si este móvil no puede quitarlo o no se ve a nadie */
  cutout: Blob | null
  /** `null` si no se ha podido mirar */
  faceFound: boolean | null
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

let cutter: Promise<Cutter> | undefined

/** Se descarga una vez y se reutiliza. Si falla, la próxima foto lo vuelve a intentar */
function getCutter(): Promise<Cutter> {
  cutter ??= import('./removeBackground').then(({ loadCutter }) => loadCutter())
  cutter.catch(() => {
    cutter = undefined
  })
  const timeout = new Promise<never>((_, reject) => {
    setTimeout(() => reject(new Error('El recorte tarda demasiado')), CUTTER_TIMEOUT_MS)
  })
  return Promise.race([cutter, timeout])
}

/**
 * Encuadra, reduce y quita el fondo de la foto en el propio móvil. Al volver a dibujarla se pierden
 * sus datos ocultos, como el lugar donde se hizo. Falla si el archivo no es una imagen; si lo que
 * falla es el recorte, sigue con la foto tal cual.
 */
export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const source = await load(file)
  try {
    const { findFace, cutOut } = await getCutter()
    const face = findFace(source)
    const framed = crop(source, frame(source.width, source.height, face), SIDE)
    const person = cutOut(framed)
    return {
      full: await encodePhoto(renderFrom(framed), false),
      cutout: person ? await encodePhoto(renderFrom(person), true) : null,
      faceFound: Boolean(face),
    }
  } catch (error) {
    console.warn('No se ha podido quitar el fondo', error)
    const framed = crop(source, frame(source.width, source.height), SIDE)
    return { full: await encodePhoto(renderFrom(framed), false), cutout: null, faceFound: null }
  }
}
