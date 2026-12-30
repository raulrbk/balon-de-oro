import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { asAdmin, fakeGroups, jueves } from '../../test/fakeGroups'
import { currentPath, renderApp, signedIn } from '../../test/renderApp'
import { GroupError } from '../groups/problems'

beforeEach(() => localStorage.clear())

const field = () => screen.findByRole('textbox', { name: 'Nombre' })
const button = (name: string) => screen.findByRole('button', { name })
const click = async (name: string) => userEvent.click(await button(name))

test('desde la plantilla se abre tu ficha y se edita', async () => {
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([jueves]))
  await userEvent.click(await screen.findByRole('link', { name: 'Dani (tú)' }))
  expect(currentPath()).toBe('/g/g1/fichas/p2')

  await userEvent.clear(await field())
  await userEvent.type(await field(), 'Dani Ruiz')
  await userEvent.click(screen.getByRole('radio', { name: 'Defensa' }))
  await click('Guardar')

  expect(groups.updatePlayer).toHaveBeenCalledWith('p2', 'Dani Ruiz', 'DEF')
  expect(await screen.findByText('Ficha guardada')).toBeVisible()
})

test('la carta cambia mientras se edita', async () => {
  renderApp('/g/g1/fichas/p2', signedIn, fakeGroups([jueves]))
  await userEvent.type(await field(), ' R.')
  await userEvent.click(screen.getByRole('radio', { name: 'Portería' }))
  const card = document.querySelector('svg')
  expect(card).toHaveTextContent('Dani R.')
  expect(card).toHaveTextContent('POR')
})

test('la ficha de otra persona solo se mira', async () => {
  renderApp('/g/g1/fichas/p1', signedIn, fakeGroups([jueves]))
  expect(await screen.findByRole('heading', { name: 'Ana' })).toBeVisible()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Guardar' })).not.toBeInTheDocument()
})

test('un admin edita la de cualquiera', async () => {
  const { groups } = renderApp('/g/g1/fichas/p1', signedIn, fakeGroups([asAdmin]))
  await userEvent.click(await screen.findByRole('radio', { name: 'Delantera' }))
  await click('Guardar')
  expect(groups.updatePlayer).toHaveBeenCalledWith('p1', 'Ana', 'FWD')
})

test('un nombre repetido se explica', async () => {
  const groups = fakeGroups([jueves])
  groups.updatePlayer.mockRejectedValueOnce(new GroupError('nameTaken', 'P0001'))
  renderApp('/g/g1/fichas/p2', signedIn, groups)
  await field()
  await click('Guardar')
  expect(await screen.findByRole('alert')).toHaveTextContent('Ya hay alguien con ese nombre')
})

test('una ficha que no existe lo dice', async () => {
  renderApp('/g/g1/fichas/otra', signedIn, fakeGroups([jueves]))
  expect(await screen.findByRole('heading', { name: 'Esta ficha no existe' })).toBeVisible()
})

test('un admin añade un invitado y va a su ficha', async () => {
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([asAdmin]))
  await userEvent.click(await screen.findByRole('link', { name: 'Añadir invitado' }))
  await userEvent.type(await field(), 'Rubén')
  await userEvent.click(screen.getByRole('radio', { name: 'Portería' }))
  await click('Añadir')
  expect(groups.addGuest).toHaveBeenCalledWith('g1', 'Rubén', 'GK')
  await waitFor(() => expect(currentPath()).toBe('/g/g1/fichas/p-nueva'))
})

test('quien no es admin no añade invitados', async () => {
  renderApp('/g/g1/fichas/nueva', signedIn, fakeGroups([jueves]))
  await waitFor(() => expect(currentPath()).toBe('/g/g1'))
  expect(screen.queryByRole('link', { name: 'Añadir invitado' })).not.toBeInTheDocument()
})
