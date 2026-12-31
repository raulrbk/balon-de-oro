import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { asAdmin, fakeGroups, jueves, season2027 } from '../../test/fakeGroups'
import { currentPath, renderApp, signedIn } from '../../test/renderApp'
import { GroupError } from '../groups/problems'

beforeEach(() => localStorage.clear())

const click = async (role: 'button' | 'link', name: string) =>
  userEvent.click(await screen.findByRole(role, { name }))
const withSeason = { ...jueves, seasons: [season2027] }

test('un admin empieza la temporada con el año ya escrito', async () => {
  const { groups } = renderApp('/g/g1', signedIn, fakeGroups([asAdmin]))
  await click('link', 'Empezar la temporada')
  const name = `Temporada ${new Date().getFullYear()}`
  expect(await screen.findByLabelText('Nombre de la temporada')).toHaveValue(name)
  await click('button', 'Empezar la temporada')
  expect(groups.startSeason).toHaveBeenCalledWith('g1', name)
})

test('sin nombre no la empieza', async () => {
  const { groups } = renderApp('/g/g1/temporada', signedIn, fakeGroups([asAdmin]))
  await userEvent.clear(await screen.findByLabelText('Nombre de la temporada'))
  await click('button', 'Empezar la temporada')
  expect(screen.getByRole('alert')).toHaveTextContent('Escribe un nombre para la temporada')
  expect(groups.startSeason).not.toHaveBeenCalled()
})

test('quien no es admin ve que aún no ha empezado, sin botón', async () => {
  renderApp('/g/g1', signedIn, fakeGroups([jueves]))
  expect(await screen.findByText('Aún no ha empezado la temporada')).toBeVisible()
  expect(screen.queryByRole('link', { name: 'Empezar la temporada' })).not.toBeInTheDocument()
})

test('cualquiera ve cómo se puntúa en un toque', async () => {
  renderApp('/g/g1', signedIn, fakeGroups([withSeason]))
  await click('link', 'Cómo se puntúa')
  expect(currentPath()).toBe('/g/g1/temporada')
  expect(screen.getByRole('heading', { level: 1, name: 'Temporada 2027' })).toBeVisible()
  expect(screen.getByText('Empezó el 10 de enero de 2027.')).toBeVisible()
  const goal = within(screen.getByRole('region', { name: 'Cómo se puntúa' }))
    .getByText('Gol')
    .closest('div')!
  expect(within(goal).getByRole('definition')).toHaveTextContent('2')
  expect(screen.getByText('Ganas, marcas 2 goles y das 1 asistencia: 8 puntos.')).toBeVisible()
  expect(screen.getByText(/al menos el 50 % de los partidos/)).toBeVisible()
  expect(screen.getByText(/48 horas para votar al MVP/)).toBeVisible()
})

test('si otro admin se adelanta, lo dice y enseña la suya', async () => {
  const groups = fakeGroups([asAdmin])
  groups.startSeason.mockImplementationOnce(() => {
    groups.getGroup.mockResolvedValue({ ...asAdmin, seasons: [season2027] })
    return Promise.reject(new GroupError('seasonOpen'))
  })
  renderApp('/g/g1/temporada', signedIn, groups)
  await click('button', 'Empezar la temporada')
  expect(await screen.findByRole('heading', { name: 'Temporada 2027' })).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('Otro admin ya ha empezado')
})

test('un nombre repetido se explica y no se pierde lo escrito', async () => {
  const groups = fakeGroups([asAdmin])
  groups.startSeason.mockRejectedValueOnce(new GroupError('seasonNameTaken'))
  renderApp('/g/g1/temporada', signedIn, groups)
  const name = await screen.findByLabelText('Nombre de la temporada')
  await userEvent.clear(name)
  await userEvent.type(name, 'Liga')
  await click('button', 'Empezar la temporada')
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Elige otro'))
  expect(name).toHaveValue('Liga')
})

const adminSeason = { ...asAdmin, seasons: [season2027] }

test('un admin cambia los puntos y ve el ejemplo antes de guardar', async () => {
  const { groups } = renderApp('/g/g1/temporada', signedIn, fakeGroups([adminSeason]))
  await click('link', 'Cambiar nombre y puntos')
  await click('button', 'Subir Gol')
  expect(screen.getByText('Ganas, marcas 2 goles y das 1 asistencia: 10 puntos.')).toBeVisible()
  await click('button', 'Bajar Gol en propia')
  await click('button', 'Bajar Mínimo de partidos')
  await userEvent.click(screen.getByRole('radio', { name: '3 días' }))
  expect(screen.getByText(/también para lo que ya habéis jugado/)).toBeVisible()
  await click('button', 'Guardar')
  expect(groups.updateSeason).toHaveBeenCalledWith('s1', {
    name: 'Temporada 2027',
    points: { ...season2027.points, goal: 3, ownGoal: -2 },
    minAttendance: 40,
    votingHours: 72,
  })
  await waitFor(() => expect(currentPath()).toBe('/g/g1/temporada'))
})

test('un gol en propia no puede sumar ni lo demás restar', async () => {
  const points = { ...season2027.points, ownGoal: 0, assist: 0 }
  const group = { ...asAdmin, seasons: [{ ...season2027, points }] }
  renderApp('/g/g1/temporada/editar', signedIn, fakeGroups([group]))
  expect(await screen.findByRole('button', { name: 'Subir Gol en propia' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Bajar Asistencia' })).toBeDisabled()
})

test('quien no es admin no llega a cambiar los puntos', async () => {
  renderApp('/g/g1/temporada/editar', signedIn, fakeGroups([withSeason]))
  await waitFor(() => expect(currentPath()).toBe('/g/g1/temporada'))
  expect(screen.queryByRole('link', { name: 'Cambiar nombre y puntos' })).not.toBeInTheDocument()
})

test('si otro admin la cierra mientras tanto, lo dice', async () => {
  const groups = fakeGroups([adminSeason])
  groups.updateSeason.mockImplementationOnce(() => {
    groups.getGroup.mockResolvedValue({
      ...asAdmin,
      seasons: [{ ...season2027, closedAt: '2027-12-20T20:00:00Z' }],
    })
    return Promise.reject(new GroupError('seasonClosed'))
  })
  renderApp('/g/g1/temporada/editar', signedIn, groups)
  await click('button', 'Guardar')
  expect(await screen.findByText('Ahora no hay ninguna temporada abierta.')).toBeVisible()
  expect(screen.getByRole('alert')).toHaveTextContent('Otro admin ya ha cerrado')
})
