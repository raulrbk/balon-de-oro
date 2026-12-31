import { expect, test, vi } from 'vitest'
import { encodePhoto, MAX_BYTES, type Render } from './encodePhoto'

const blob = (bytes: number, type: string) => ({ size: bytes, type }) as Blob

test('usa WebP si el navegador sabe', async () => {
  const render = vi.fn<Render>((_, type) => Promise.resolve(blob(40_000, type)))
  expect(await encodePhoto(render, true)).toMatchObject({ type: 'image/webp', size: 40_000 })
  expect(render).toHaveBeenCalledTimes(1)
})

test('si no sabe WebP, sin fondo va en PNG y con fondo en JPEG', async () => {
  // Safari no falla: devuelve un PNG aunque se le pida WebP
  const safari: Render = (_, type) =>
    Promise.resolve(blob(90_000, type === 'image/webp' ? 'image/png' : type))
  expect((await encodePhoto(safari, true)).type).toBe('image/png')
  expect((await encodePhoto(safari, false)).type).toBe('image/jpeg')
})

test('si pesa demasiado, la reduce hasta que cabe', async () => {
  const heavy: Render = (size) => Promise.resolve(blob(size * size * 2.5, 'image/png'))
  const photo = await encodePhoto(heavy, true)
  expect(photo.size).toBeLessThanOrEqual(MAX_BYTES)
})

test('si no hay manera de que quepa, falla en lugar de subirla', async () => {
  await expect(encodePhoto(() => Promise.resolve(blob(9e6, 'image/png')), true)).rejects.toThrow()
})
