import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'
import { asAdmin, fakeGroups, jueves } from '../../test/fakeGroups'
import { renderApp, signedIn } from '../../test/renderApp'
import type { Group } from '../groups/api'
import { GroupError } from '../groups/problems'
import { preparePhoto } from './preparePhoto'

vi.mock('./preparePhoto')
const full = new Blob(['con fondo'], { type: 'image/webp' })
const cutout = new Blob(['sin fondo'], { type: 'image/webp' })

beforeEach(() => {
  localStorage.clear()
  vi.mocked(preparePhoto).mockReset().mockResolvedValue({ full, cutout: null, faceFound: null })
  URL.createObjectURL = vi.fn(() => 'blob:previa')
  URL.revokeObjectURL = vi.fn()
})

const button = (name: string) => screen.findByRole('button', { name })
const click = async (name: string) => userEvent.click(await button(name))
const choose = async (label = 'Poner foto') =>
  userEvent.upload(
    await screen.findByLabelText(label),
    new File(['x'], 'yo.jpg', { type: 'image/jpeg' }),
  )
const cardPhoto = () => document.querySelector('image')?.getAttribute('href')

const withPhoto = (group: Group, id: string): Group => ({
  ...group,
  members: group.members.map((m) => (m.id === id ? { ...m, photoPath: `g1/${id}/a.webp` } : m)),
})

test('la foto se ve en la carta antes de guardarla', async () => {
  const { groups } = renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  await button('Guardar foto')
  expect(cardPhoto()).toBe('blob:previa')
  expect(groups.savePhoto).not.toHaveBeenCalled()

  await click('Guardar foto')
  expect(groups.savePhoto).toHaveBeenCalledWith('g1', 'p2', full)
  expect(await screen.findByLabelText('Poner foto')).toBeInTheDocument()
})

test('se elige entre sin fondo y con fondo, y se guarda lo elegido', async () => {
  vi.mocked(preparePhoto).mockResolvedValue({ full, cutout, faceFound: true })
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
  vi.mocked(preparePhoto).mockResolvedValue({ full, cutout, faceFound: false })
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await screen.findByText(/No se ve bien la cara/)).toBeVisible()
  // Sin una cara clara el recorte suele salir mal, así que se propone la foto entera
  expect(screen.getByRole('radio', { name: 'Con fondo' })).toBeChecked()
  expect(await button('Guardar foto')).toBeEnabled()
})

test('si el móvil no puede quitar el fondo, se sigue con la foto tal cual', async () => {
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await choose()
  expect(await button('Guardar foto')).toBeEnabled()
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
