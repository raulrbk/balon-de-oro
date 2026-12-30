import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { fakeGroups, jueves } from '../../test/fakeGroups'
import { currentPath, renderApp, signedIn } from '../../test/renderApp'
import { GroupError } from './problems'

beforeEach(() => localStorage.clear())

const field = (name: string) => screen.findByRole('textbox', { name })
const click = async (role: 'button' | 'link', name: string) =>
  userEvent.click(await screen.findByRole(role, { name }))

test('sin grupos, la portada explica las dos formas de entrar en uno', async () => {
  renderApp('/')
  expect(await screen.findByRole('link', { name: 'Crear un grupo' })).toBeVisible()
  expect(screen.getByText(/toca el enlace de invitación/)).toBeVisible()
  expect(screen.getByText('dani@example.com')).toBeVisible()
})

test('con un grupo, la portada lo abre y enseña quién está', async () => {
  renderApp('/', signedIn, fakeGroups([jueves]))
  expect(await screen.findByRole('heading', { level: 1, name: 'Los del jueves' })).toBeVisible()
  expect(currentPath()).toBe('/g/g1')

  const squad = within(screen.getByRole('region', { name: 'Plantilla' }))
  expect(squad.getAllByRole('listitem')).toHaveLength(2)
  expect(squad.getByRole('link', { name: 'Ana, Admin' })).toBeVisible()
  expect(squad.getByRole('link', { name: 'Dani (tú)' })).toBeVisible()
})

test('quien está de baja no sale entre los miembros', async () => {
  const [ana, dani] = jueves.members
  const group = { ...jueves, members: [{ ...ana!, isActive: false }, dani!] }
  renderApp('/g/g1', signedIn, fakeGroups([group]))
  expect(await screen.findByRole('link', { name: 'Dani (tú)' })).toBeVisible()
  expect(screen.queryByRole('link', { name: /Ana/ })).not.toBeInTheDocument()
})

test('la plantilla va por líneas, con "Sin posición" al final y la marca de invitado', async () => {
  const [ana, dani] = jueves.members
  const members = [
    { ...ana!, position: 'FWD' as const, photoPath: 'g1/p1/a.webp' },
    dani!,
    { ...dani!, id: 'p3', userId: null, name: 'Rubén', position: 'GK' as const },
  ]
  renderApp('/g/g1', signedIn, fakeGroups([{ ...jueves, members }]))

  const portero = await screen.findByRole('list', { name: 'Portería' })
  expect(within(portero).getByRole('link', { name: 'Rubén, Invitado' })).toBeVisible()
  expect(screen.getAllByRole('list').map((list) => list.getAttribute('aria-label'))).toEqual([
    'Portería',
    'Delantera',
    'Sin posición',
  ])
  await waitFor(() =>
    expect(document.querySelector('image')).toHaveAttribute(
      'href',
      'https://fotos.local/g1/p1/a.webp',
    ),
  )
})

test('recuerda completar la ficha, y se puede cerrar para siempre', async () => {
  const groups = fakeGroups([jueves])
  const { unmount } = renderApp('/g/g1', signedIn, groups)
  expect(await screen.findByText('A tu carta le falta tu foto y tu posición.')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Completar mi ficha' })).toHaveAttribute(
    'href',
    '/g/g1/fichas/p2',
  )
  await click('button', 'Ahora no')
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument()

  unmount()
  renderApp('/g/g1', signedIn, groups)
  expect(await screen.findByRole('region', { name: 'Plantilla' })).toBeVisible()
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
})

test('con la ficha completa no recuerda nada', async () => {
  const [ana, dani] = jueves.members
  const members = [ana!, { ...dani!, position: 'DEF' as const, photoPath: 'g1/p2/a.webp' }]
  renderApp('/g/g1', signedIn, fakeGroups([{ ...jueves, members }]))
  expect(await screen.findByRole('region', { name: 'Plantilla' })).toBeVisible()
  expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
})

test('un grupo que no existe o no es tuyo dice lo mismo', async () => {
  renderApp('/g/ajeno', signedIn, fakeGroups([jueves]))
  expect(await screen.findByRole('heading', { name: 'No puedes ver este grupo' })).toBeVisible()
})

test('crear un grupo pide los dos nombres y lo abre', async () => {
  const { groups } = renderApp('/grupos/nuevo', { ...signedIn, name: 'Dani Ruiz' })
  expect(await field('Tu nombre')).toHaveValue('Dani Ruiz')

  await userEvent.type(await field('Nombre del grupo'), 'Los del jueves')
  await click('button', 'Crear grupo')

  expect(groups.createGroup).toHaveBeenCalledWith('Los del jueves', 'Dani Ruiz')
  await waitFor(() => expect(currentPath()).toBe('/g/g-nuevo'))
})

test('sin escribir los nombres no se envía nada', async () => {
  const { groups } = renderApp('/grupos/nuevo')
  await click('button', 'Crear grupo')
  expect(screen.getByRole('alert')).toHaveTextContent('Escribe un nombre')
  expect(groups.createGroup).not.toHaveBeenCalled()
})

test('al llegar al límite de grupos lo explica', async () => {
  const { groups } = renderApp('/grupos/nuevo')
  groups.createGroup.mockRejectedValueOnce(new GroupError('tooManyGroups'))
  await userEvent.type(await field('Nombre del grupo'), 'Sexto')
  await userEvent.type(await field('Tu nombre'), 'Dani')
  await click('button', 'Crear grupo')
  expect(await screen.findByRole('alert')).toHaveTextContent('Ya has creado 5 grupos')
})

test('si la sesión se recupera sola, la pantalla también', async () => {
  const groups = fakeGroups([jueves])
  groups.getGroup.mockRejectedValueOnce(new GroupError('noSession', '42501'))
  const { set } = renderApp('/g/g1', signedIn, groups)
  expect(await screen.findByRole('alert')).toHaveTextContent('comprobar tu sesión')

  act(() => set({ ...signedIn }))
  expect(await screen.findByRole('heading', { name: 'Los del jueves' })).toBeVisible()
})

test('si falla la carga, deja reintentar', async () => {
  const groups = fakeGroups([jueves])
  groups.getGroup.mockRejectedValueOnce(new GroupError('unknown', '500'))
  renderApp('/g/g1', signedIn, groups)
  await click('button', 'Reintentar')
  expect(await screen.findByRole('heading', { name: 'Los del jueves' })).toBeVisible()
})
