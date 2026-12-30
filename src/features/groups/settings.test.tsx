import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { asAdmin, fakeGroups, jueves } from '../../test/fakeGroups'
import { currentPath, renderApp, signedIn } from '../../test/renderApp'
import type { Group } from './api'
import { GroupError } from './problems'

beforeEach(() => localStorage.clear())

const button = (name: string) => screen.findByRole('button', { name })
const click = async (name: string) => userEvent.click(await button(name))
const beto = {
  id: 'p3',
  userId: 'u-beto',
  name: 'Beto',
  isAdmin: false,
  isActive: true,
  position: null,
  photoPath: null,
}
const withBeto: Group = { ...asAdmin, members: [...asAdmin.members, beto] }

test('quien no es admin no entra en los ajustes ni ve el acceso', async () => {
  renderApp('/g/g1/ajustes', signedIn, fakeGroups([jueves]))
  await waitFor(() => expect(currentPath()).toBe('/g/g1'))
  expect(screen.queryByRole('link', { name: 'Ajustes' })).not.toBeInTheDocument()
})

test('el admin llega a los ajustes desde el grupo y cambia el nombre', async () => {
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([asAdmin]))
  await userEvent.click(await screen.findByRole('link', { name: 'Ajustes' }))
  const field = await screen.findByRole('textbox', { name: 'Nombre del grupo' })
  await userEvent.clear(field)
  await userEvent.type(field, 'Los del lunes')
  await click('Guardar nombre')
  expect(groups.renameGroup).toHaveBeenCalledWith('g1', 'Los del lunes')
  expect(await screen.findByText('Nombre guardado')).toBeVisible()
})

test('expulsar pide confirmación y se puede cancelar', async () => {
  const { groups } = renderApp('/g/g1/ajustes', signedIn, fakeGroups([withBeto]))
  await click('Expulsar a Beto')
  expect(screen.getByText(/Beto dejará de ver el grupo/)).toBeVisible()
  await click('Cancelar')
  expect(groups.removeMember).not.toHaveBeenCalled()

  await click('Expulsar a Beto')
  await click('Sí, expulsar')
  expect(groups.removeMember).toHaveBeenCalledWith('p3')
})

test('nombrar admin es directo, y quitarlo pide confirmación', async () => {
  const { groups } = renderApp('/g/g1/ajustes', signedIn, fakeGroups([withBeto]))
  await click('Hacer admin a Beto')
  expect(groups.setAdmin).toHaveBeenCalledWith('p3', true)

  await click('Quitar admin a Ana')
  await click('Sí, quitar')
  expect(groups.setAdmin).toHaveBeenCalledWith('p1', false)
})

test('nadie puede expulsarse a sí mismo', async () => {
  renderApp('/g/g1/ajustes', signedIn, fakeGroups([withBeto]))
  expect(await button('Expulsar a Ana')).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Expulsar a Dani' })).not.toBeInTheDocument()
})

test('si eres el único admin, explica por qué no puedes dejarlo', async () => {
  const groups = fakeGroups([asAdmin])
  groups.setAdmin.mockRejectedValueOnce(new GroupError('lastAdmin', 'P0001'))
  renderApp('/g/g1/ajustes', signedIn, groups)
  await click('Quitar admin a Dani')
  await click('Sí, quitar')
  expect(await screen.findByRole('alert')).toHaveTextContent('Nombra antes a otro admin')
})

test('se puede readmitir a quien se expulsó', async () => {
  const group = { ...asAdmin, members: [...asAdmin.members, { ...beto, isActive: false }] }
  const { groups } = renderApp('/g/g1/ajustes', signedIn, fakeGroups([group]))
  const removed = await screen.findByRole('list', { name: 'De baja' })
  await userEvent.click(within(removed).getByRole('button', { name: 'Readmitir a Beto' }))
  expect(groups.readmitMember).toHaveBeenCalledWith('p3')
})

test('a un invitado se le da de baja, y no se le puede hacer admin', async () => {
  const guest = { ...beto, userId: null, name: 'Rubén' }
  const group = { ...asAdmin, members: [...asAdmin.members, guest] }
  const { groups } = renderApp('/g/g1/ajustes', signedIn, fakeGroups([group]))
  await click('Dar de baja a Rubén')
  await click('Sí, dar de baja')
  expect(groups.removeMember).toHaveBeenCalledWith('p3')
  expect(screen.queryByRole('button', { name: 'Hacer admin a Rubén' })).not.toBeInTheDocument()
})

test('anular el enlace y cambiarlo por otro piden confirmación', async () => {
  const groups = fakeGroups([asAdmin])
  groups.getInvite.mockResolvedValue({ token: 'abc', expiresAt: '2027-01-04T10:00:00Z' })
  renderApp('/g/g1/ajustes', signedIn, groups)
  await click('Anular el enlace')
  await click('Sí, anular')
  expect(groups.revokeInvite).toHaveBeenCalledWith('g1')

  await click('Cambiar por otro')
  await click('Sí, cambiar')
  expect(groups.renewInvite).toHaveBeenCalledWith('g1')
})

const lunes: Group = { ...jueves, id: 'g2', name: 'Los del lunes' }

test('con un solo grupo no hay selector', async () => {
  renderApp('/g/g1', signedIn, fakeGroups([jueves]))
  expect(await screen.findByRole('link', { name: 'Dani (tú)' })).toBeVisible()
  expect(screen.queryByRole('combobox')).not.toBeInTheDocument()
})

test('con dos grupos se cambia de uno a otro, y la portada recuerda el último', async () => {
  const groups = fakeGroups([jueves, lunes])
  renderApp('/g/g1', signedIn, groups)
  await userEvent.selectOptions(await screen.findByRole('combobox', { name: 'Grupo' }), 'g2')
  expect(await screen.findByRole('heading', { name: 'Los del lunes' })).toBeVisible()
  expect(localStorage.getItem('balon-de-oro-ultimo-grupo')).toBe('g2')
})

test('la portada abre el último grupo, u otro si ya no estás en él', async () => {
  localStorage.setItem('balon-de-oro-ultimo-grupo', 'g2')
  renderApp('/', signedIn, fakeGroups([jueves, lunes]))
  await waitFor(() => expect(currentPath()).toBe('/g/g2'))
})

test('si ya no estás en el último grupo, la portada abre otro', async () => {
  localStorage.setItem('balon-de-oro-ultimo-grupo', 'g-antiguo')
  renderApp('/', signedIn, fakeGroups([jueves, lunes]))
  await waitFor(() => expect(currentPath()).toBe('/g/g1'))
})
