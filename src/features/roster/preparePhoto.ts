import { createCanvas, crop } from './canvas'
import { encodePhoto, type Render } from './encodePhoto'
import { frame, leavesGap, type Size, type Square } from './framing'
import type { Cutter } from './removeBackground'

/** Más grande no se nota en la carta, y en un móvil antiguo podría agotar la memoria */
const WORKING_SIZE = 1024
/** Lado de la foto encuadrada */
const SIDE = 600

/** Con mala cobertura, mejor seguir con la foto tal cual que esperar sin fin */
const CUTTER_TIMEOUT_MS = 25_000

/** La foto ya encuadrada: lo que se sube y la dirección para verla */
export interface RenderedPhoto {
  blob: Blob
  url: string
}

export interface PreparedPhoto {
  size: Size
  /** Enteras y sin encuadrar, para verlas mientras se mueven con los dedos */
  whole: { full: Blob; cutout: Blob }
  /** El encuadre que propone la app, con fondo y sin él */
  start: { full: Square; cutout: Square }
  /** `false` si este móvil no puede quitar el fondo o no se ve a nadie */
  canCut: boolean
  /** `null` si no se ha podido mirar */
  faceFound: boolean | null
  /** La foto con ese encuadre, lista para subir. Quien la pide libera la dirección */
  render: (square: Square, version: Version) => Promise<RenderedPhoto>
}

export type Version = 'full' | 'cutout'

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
    // Una imagen ya recortada saldría con el fondo negro al pasarla a JPEG
    context.fillStyle = 'white'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas
  } finally {
    URL.revokeObjectURL(url)
  }
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No se ha podido convertir'))),
      type,
      quality,
    )
  })

const renderFrom =
  (source: HTMLCanvasElement): Render =>
  (size, type, quality) =>
    toBlob(crop(source, { x: 0, y: 0, size: source.width }, size), type, quality)

async function rendered(framed: HTMLCanvasElement, transparent: boolean): Promise<RenderedPhoto> {
  const blob = await encodePhoto(renderFrom(framed), transparent)
  const url = URL.createObjectURL(blob)
  // Ya abierta, para que la carta no parpadee al enseñarla. Si falla, se abrirá al enseñarla
  const image = new Image()
  image.src = url
  await image.decode().catch(() => undefined)
  return { blob, url }
}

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
 * Reduce la foto, busca la cara y quita el fondo en el propio móvil. Al volver a dibujarla se pierden
 * sus datos ocultos, como el lugar donde se hizo. Falla si el archivo no es una imagen; si lo que
 * falla es el recorte, sigue con la foto tal cual.
 */
export async function preparePhoto(file: Blob): Promise<PreparedPhoto> {
  const source = await load(file)
  const size = { width: source.width, height: source.height }
  const full = await toBlob(source, 'image/jpeg', 0.85)

  const renderFull = (square: Square) =>
    rendered(crop(source, square, SIDE), leavesGap(square, size))
  const plain = (faceFound: boolean | null, start: Square): PreparedPhoto => ({
    size,
    whole: { full, cutout: full },
    start: { full: start, cutout: start },
    canCut: false,
    faceFound,
    render: renderFull,
  })

  try {
    const { findFace, cutOut } = await getCutter()
    const face = findFace(source)
    const start = { full: frame(size, face), cutout: frame(size, face, true) }
    const faceFound = Boolean(face)
    if (!cutOut(crop(source, start.cutout, SIDE))) return plain(faceFound, start.full)

    // Con la foto entera la silueta sale menos fina, pero basta mientras se mueve
    const wholePerson = cutOut(source)
    return {
      size,
      whole: { full, cutout: wholePerson ? await toBlob(wholePerson, 'image/webp', 0.85) : full },
      start,
      canCut: true,
      faceFound,
      // `async`: así, si el recorte falla, llega como un error que la pantalla sabe contar
      render: async (square, version) => {
        if (version === 'full') return renderFull(square)
        const framed = crop(source, square, SIDE)
        const person = cutOut(framed) ?? (wholePerson && crop(wholePerson, square, SIDE))
        return rendered(person ?? framed, true)
      },
    }
  } catch (error) {
    console.warn('No se ha podido quitar el fondo', error)
    return plain(null, frame(size))
  }
}
