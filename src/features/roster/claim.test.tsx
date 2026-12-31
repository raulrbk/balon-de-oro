import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { asAdmin, fakeGroups, jueves } from '../../test/fakeGroups'
import { currentPath, renderApp, signedIn } from '../../test/renderApp'
import { playerInviteUrl, whatsAppUrl } from '../groups/inviteLinks'
import { GroupError } from '../groups/problems'

beforeEach(() => localStorage.clear())

const click = async (name: string) => userEvent.click(await screen.findByRole('button', { name }))
const guest = { ...jueves.members[1]!, id: 'p3', userId: null, name: 'Rubén' }

test('un admin crea el enlace personal y lo manda por WhatsApp', async () => {
  const group = { ...asAdmin, members: [...asAdmin.members, guest] }
  const { groups } = renderApp('/g/g1/fichas/p3', signedIn, fakeGroups([group]))
  groups.renewPlayerInvite.mockImplementationOnce(() => {
    groups.getPlayerInvite.mockResolvedValue({ token: 'r1', expiresAt: '2027-01-04T10:00:00Z' })
    return Promise.resolve()
  })
  await click('Crear enlace personal')
  expect(groups.renewPlayerInvite).toHaveBeenCalledWith('p3')
  expect(await screen.findByRole('link', { name: 'Invitar a Rubén' })).toHaveAttribute(
    'href',
    whatsAppUrl(
      'Rubén, esta es tu ficha de Los del jueves en Balón de Oro:',
      playerInviteUrl('r1'),
    ),
  )
})

test('una ficha con cuenta no tiene enlace personal', async () => {
  const { groups } = renderApp('/g/g1/fichas/p1', signedIn, fakeGroups([asAdmin]))
  expect(await screen.findByRole('button', { name: 'Guardar' })).toBeVisible()
  expect(screen.queryByText('Enlace personal')).not.toBeInTheDocument()
  expect(groups.getPlayerInvite).not.toHaveBeenCalled()
})

test('quien toca el enlace ve la ficha y se queda con ella', async () => {
  const { groups } = renderApp('/ficha/r1')
  expect(await screen.findByRole('heading', { name: 'Rubén' })).toBeVisible()
  expect(screen.queryByText(/con otra ficha/)).not.toBeInTheDocument()
  await click('Es mía')
  expect(groups.claimPlayer).toHaveBeenCalledWith('r1', null)
  await waitFor(() => expect(currentPath()).toBe('/g/g1'))
})

test('si ya tenía otra ficha, avisa de que se cambia', async () => {
  const groups = fakeGroups()
  groups.previewPlayerInvite.mockResolvedValue({
    groupName: 'Los del jueves',
    playerName: 'Rubén',
    position: null,
    replaces: true,
    ownPhoto: 'g1/p2/a.webp',
  })
  renderApp('/ficha/r1', signedIn, groups)
  expect(await screen.findByText(/con otra ficha/)).toBeVisible()
  await click('Es mía')
  expect(groups.claimPlayer).toHaveBeenCalledWith('r1', 'g1/p2/a.webp')
})

test('un enlace gastado lo explica', async () => {
  const groups = fakeGroups()
  groups.previewPlayerInvite.mockRejectedValue(new GroupError('inviteInvalid', 'P0001'))
  renderApp('/ficha/r1', signedIn, groups)
  expect(await screen.findByRole('heading', { name: 'Este enlace ya no sirve' })).toBeVisible()
  expect(screen.getByText(/una sola vez/)).toBeVisible()
})
