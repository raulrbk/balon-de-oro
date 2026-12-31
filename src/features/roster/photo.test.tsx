import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { asAdmin, fakeGroups, jueves } from '../../test/fakeGroups'
import { renderApp, signedIn } from '../../test/renderApp'
import type { Group } from '../groups/api'
import { GroupError } from '../groups/problems'
import type { Square } from './framing'
import { preparePhoto, type PreparedPhoto, type Version } from './preparePhoto'

vi.mock('./preparePhoto')
const full = new Blob(['con fondo'], { type: 'image/webp' })
const cutout = new Blob(['sin fondo'], { type: 'image/webp' })
const render = vi.fn((_: Square, version: Version) =>
  Promise.resolve({ blob: version === 'full' ? full : cutout, url: `blob:${version}` }),
)
const start = { x: 100, y: 200, size: 400 }
const prepared: PreparedPhoto = {
  size: { width: 800, height: 1000 },
  whole: { full, cutout },
  start: { full: start, cutout: start },
  canCut: true,
  faceFound: true,
  render,
}
const uncut: PreparedPhoto = { ...prepared, canCut: false, faceFound: null }

beforeEach(() => {
  localStorage.clear()
  vi.mocked(preparePhoto).mockReset().mockResolvedValue(uncut)
  render.mockClear()
  URL.createObjectURL = vi.fn(() => 'blob:previa')
  URL.revokeObjectURL = vi.fn()
})

const button = (name: string) => screen.findByRole('button', { name })
const click = async (name: string) => {
  const found = await button(name)
  await waitFor(() => expect(found).toBeEnabled())
  await userEvent.click(found)
}
const choose = async (label = 'Poner foto') =>
  userEvent.upload(
    await screen.findByLabelText(label),
    new File(['x'], 'yo.jpg', { type: 'image/jpeg' }),
  )
const cardPhoto = () =>
  document.querySelector('image:not([visibility=hidden])')?.getAttribute('href')

const withPhoto = (group: Group, id: string): Group => ({
  ...group,
  members: group.members.map((m) => (m.id === id ? { ...m, photoPath: `g1/${id}/a.webp` } : m)),
})

test('la foto se ve en la carta antes de guardarla', async () => {
  const { groups } = renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  await button('Guardar foto')
  expect(cardPhoto()).toBe('blob:previa')
  await waitFor(() => expect(cardPhoto()).toBe('blob:full'))
  expect(groups.savePhoto).not.toHaveBeenCalled()

  await click('Guardar foto')
  expect(groups.savePhoto).toHaveBeenCalledWith('g1', 'p2', full)
  expect(await screen.findByLabelText('Poner foto')).toBeInTheDocument()
})

test('se elige entre sin fondo y con fondo, y se guarda lo elegido', async () => {
  vi.mocked(preparePhoto).mockResolvedValue(prepared)
  const { groups } = renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await screen.findByRole('radio', { name: 'Sin fondo' })).toBeChecked()
  await click('Guardar foto')
  expect(groups.savePhoto).toHaveBeenLastCalledWith('g1', 'p2', cutout)

  await choose()
  await userEvent.click(await screen.findByRole('radio', { name: 'Con fondo' }))
  await click('Guardar foto')
  expect(groups.savePhoto).toHaveBeenLastCalledWith('g1', 'p2', full)
})

test('si no se ve la cara, lo sugiere sin impedir guardarla', async () => {
  vi.mocked(preparePhoto).mockResolvedValue({ ...prepared, faceFound: false })
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await screen.findByText(/No se ve bien la cara/)).toBeVisible()
  // Sin una cara clara el recorte suele salir mal, así que se propone la foto entera
  expect(screen.getByRole('radio', { name: 'Con fondo' })).toBeChecked()
  await waitFor(async () => expect(await button('Guardar foto')).toBeEnabled())
})

test('si el móvil no puede quitar el fondo, se sigue con la foto tal cual', async () => {
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  await waitFor(async () => expect(await button('Guardar foto')).toBeEnabled())
  expect(screen.queryByRole('radio', { name: 'Sin fondo' })).not.toBeInTheDocument()
})

test('cancelar deja la carta como estaba', async () => {
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  await click('Cancelar')
  expect(cardPhoto()).toBeUndefined()
})

test('si falla la subida, se reintenta sin volver a elegirla', async () => {
  const { groups } = renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  groups.savePhoto.mockRejectedValueOnce(new GroupError('offline'))
  await choose()
  await click('Guardar foto')
  expect(await screen.findByRole('alert')).toHaveTextContent('No hay conexión')
  await click('Guardar foto')
  expect(groups.savePhoto).toHaveBeenCalledTimes(2)
  expect(preparePhoto).toHaveBeenCalledTimes(1)
})

test('un archivo que no es una imagen lo dice', async () => {
  vi.mocked(preparePhoto).mockRejectedValueOnce(new Error('no se puede leer'))
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await screen.findByRole('alert')).toHaveTextContent('No hemos podido abrir ese archivo')
})

test('quitar la foto pide confirmación', async () => {
  const { groups } = renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([withPhoto(jueves, 'p2')]))
  await waitFor(() => expect(cardPhoto()).toContain('g1/p2/a.webp'))
  await click('Quitar foto')
  await click('Sí, quitar')
  expect(groups.removePhoto).toHaveBeenCalledWith('p2')
})

test('un admin quita la foto de alguien con cuenta, pero no la pone', async () => {
  renderApp('/g/g1/fichas/p1', signedIn, fakeGroups([withPhoto(asAdmin, 'p1')]))
  expect(await button('Quitar foto')).toBeVisible()
  expect(screen.queryByLabelText(/Cambiar foto|Poner foto/)).not.toBeInTheDocument()
})

test('un admin pone la foto de un invitado', async () => {
  const guest = { ...jueves.members[1]!, id: 'p3', userId: null, name: 'Rubén' }
  const group = { ...asAdmin, members: [...asAdmin.members, guest] }
  renderApp('/g/g1/fichas/p3', signedIn, fakeGroups([group]))
  expect(await screen.findByLabelText('Poner foto')).toBeInTheDocument()
})

test('la foto se mueve y se amplía a mano, y se guarda como se ve', async () => {
  const { groups } = renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await screen.findByText(/Mueve la foto con el dedo/)).toBeVisible()
  screen.getByRole('group', { name: /Encuadre de la foto/ }).focus()
  await userEvent.keyboard('{ArrowDown}')
  const size = screen.getByRole<HTMLInputElement>('slider', { name: 'Tamaño' })
  fireEvent.change(size, { target: { value: Number(size.value) + 10 } })
  await click('Guardar foto')

  const [saved] = render.mock.lastCall!
  expect(saved.y + saved.size / 2).toBeLessThan(start.y + start.size / 2)
  expect(saved.size).toBeLessThan(start.size)
  expect(groups.savePhoto).toHaveBeenCalledTimes(1)
})

test('se puede volver al encuadre automático', async () => {
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  ;(await screen.findByRole('group', { name: /Encuadre de la foto/ })).focus()
  await userEvent.keyboard('{ArrowLeft}')
  await click('Volver a centrarla')
  await waitFor(() => expect(render).toHaveBeenLastCalledWith(start, 'full'))
  expect(screen.queryByRole('button', { name: 'Volver a centrarla' })).not.toBeInTheDocument()
})

test('si falla el recorte al moverla, lo dice y se puede volver a intentar', async () => {
  render.mockRejectedValueOnce(new Error('sin memoria'))
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await screen.findByRole('alert')).toHaveTextContent('Muévela un poco')
  screen.getByRole('group', { name: /Encuadre de la foto/ }).focus()
  await userEvent.keyboard('{ArrowUp}')
  await waitFor(async () => expect(await button('Guardar foto')).toBeEnabled())
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
