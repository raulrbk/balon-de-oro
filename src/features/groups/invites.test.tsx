import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { asAdmin, fakeGroups, jueves } from '../../test/fakeGroups'
import { currentPath, renderApp, signedIn } from '../../test/renderApp'
import { GroupError } from './problems'
import { inviteUrl, whatsAppUrl } from './inviteLinks'

beforeEach(() => localStorage.clear())

const button = (name: string) => screen.findByRole('button', { name })
const invite = { token: 'abc123', expiresAt: '2027-01-04T10:00:00Z' }

test('el enlace de WhatsApp lleva el mensaje bien escrito, con tildes y símbolos', () => {
  const url = new URL(
    whatsAppUrl('Únete a Pádel & Fútbol 100% en Balón de Oro:', inviteUrl('abc123')),
  )
  expect(url.origin + url.pathname).toBe('https://wa.me/')
  expect([...url.searchParams.keys()]).toEqual(['text'])
  expect(url.searchParams.get('text')).toBe(
    `Únete a Pádel & Fútbol 100% en Balón de Oro: ${inviteUrl('abc123')}`,
  )
})

test('quien no es admin no ve cómo invitar, ni se pide el enlace', async () => {
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([jueves]))
  expect(await screen.findByRole('link', { name: 'Dani (tú)' })).toBeVisible()
  expect(screen.queryByText(/WhatsApp/)).not.toBeInTheDocument()
  expect(groups.getInvite).not.toHaveBeenCalled()
})

test('sin enlace vivo, el admin lo crea y aparece el botón de WhatsApp', async () => {
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([asAdmin]))
  groups.renewInvite.mockImplementationOnce(() => {
    groups.getInvite.mockResolvedValue(invite)
    return Promise.resolve()
  })
  await userEvent.click(await button('Crear enlace de invitación'))

  expect(groups.renewInvite).toHaveBeenCalledWith('g1')
  const link = await screen.findByRole('link', { name: 'Invitar por WhatsApp' })
  expect(link).toHaveAttribute(
    'href',
    whatsAppUrl('Únete a Los del jueves en Balón de Oro:', inviteUrl('abc123')),
  )
  expect(screen.getByText(/Caduca el 4 de enero/)).toBeVisible()
})

test('se puede copiar el enlace para otra app', async () => {
  const user = userEvent.setup()
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([asAdmin]))
  groups.getInvite.mockResolvedValue(invite)
  await user.click(await button('Copiar enlace'))
  expect(await navigator.clipboard.readText()).toBe(inviteUrl('abc123'))
  expect(await button('Enlace copiado')).toBeVisible()
})

test('unirse enseña el grupo y tu nombre, y al aceptar lo abre', async () => {
  const { groups } = renderApp('/unirse/abc123', { ...signedIn, name: 'Dani Ruiz' })
  expect(await screen.findByRole('heading', { name: 'Los del jueves' })).toBeVisible()
  expect(screen.getByRole('textbox', { name: 'Tu nombre' })).toHaveValue('Dani Ruiz')
  await userEvent.click(await button('Unirme'))

  expect(groups.joinGroup).toHaveBeenCalledWith('abc123', 'Dani Ruiz')
  await waitFor(() => expect(currentPath()).toBe('/g/g1'))
})

test('si ya estás dentro, el enlace te lleva al grupo', async () => {
  const groups = fakeGroups([jueves])
  groups.previewInvite.mockResolvedValue({ status: 'member', name: jueves.name, groupId: 'g1' })
  renderApp('/unirse/abc123', signedIn, groups)
  await waitFor(() => expect(currentPath()).toBe('/g/g1'))
})

test('un enlace que ya no sirve lo dice y explica qué hacer', async () => {
  const groups = fakeGroups()
  groups.previewInvite.mockRejectedValue(new GroupError('inviteInvalid', 'P0001'))
  renderApp('/unirse/viejo', signedIn, groups)
  expect(await screen.findByRole('heading', { name: 'Este enlace ya no sirve' })).toBeVisible()
  expect(screen.getByText(/Pide uno nuevo/)).toBeVisible()
})

test('a quien se expulsó se le dice con quién hablar', async () => {
  const groups = fakeGroups()
  groups.previewInvite.mockResolvedValue({ status: 'removed', name: jueves.name, groupId: null })
  renderApp('/unirse/abc123', signedIn, groups)
  expect(await screen.findByRole('heading', { name: 'No puedes volver a entrar' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Unirme' })).not.toBeInTheDocument()
})

test('si el nombre está cogido, se puede cambiar y repetir', async () => {
  const { groups } = renderApp('/unirse/abc123', { ...signedIn, name: 'Ana' })
  groups.joinGroup.mockRejectedValueOnce(new GroupError('nameTaken', 'P0001'))
  await userEvent.click(await button('Unirme'))
  expect(await screen.findByRole('alert')).toHaveTextContent('Ya hay alguien con ese nombre')
  expect(screen.getByText(/pide a un admin tu enlace personal/)).toBeVisible()
  expect(await button('Unirme')).toBeEnabled()
})
