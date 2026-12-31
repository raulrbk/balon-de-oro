/** El límite del almacén */
export const MAX_BYTES = 512_000
const SIZES = [600, 480, 400, 320]
const QUALITY = 0.85

/** Dibuja la foto a ese tamaño y la convierte. El navegador puede devolver otro tipo si no sabe */
export type Render = (size: number, type: string, quality: number) => Promise<Blob>

/** La foto lista para subir: en el formato más ligero que sepa el móvil y por debajo del límite */
export async function encodePhoto(render: Render, transparent: boolean): Promise<Blob> {
  const fallback = transparent ? 'image/png' : 'image/jpeg'
  for (const size of SIZES) {
    let photo = await render(size, 'image/webp', QUALITY)
    if (photo.type !== 'image/webp') photo = await render(size, fallback, QUALITY)
    if (photo.size <= MAX_BYTES) return photo
  }
  throw new Error('La foto no cabe ni reducida')
}
