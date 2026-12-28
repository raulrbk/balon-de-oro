import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useLocation } from 'react-router'
import { beforeEach, expect, test } from 'vitest'
import type { AuthState } from '../features/identity/auth'
import { fakeAuth } from '../test/fakeAuth'
import App from './App'

const signedIn: AuthState = { status: 'signedIn', email: 'dani@example.com' }

function Path() {
  const { pathname, search } = useLocation()
  return <p data-testid="ruta">{pathname + search}</p>
}

function renderApp(path: string, state: AuthState) {
  const fake = fakeAuth(state)
  render(
    <MemoryRouter initialEntries={[path]}>
      <App auth={fake.auth} />
      <Path />
    </MemoryRouter>,
  )
  return fake
}

const currentPath = () => screen.getByTestId('ruta').textContent

beforeEach(() => sessionStorage.clear())

test('sin sesión, una ruta interior lleva a entrar', () => {
  renderApp('/unirse/abc', { status: 'signedOut' })
  expect(currentPath()).toBe('/entrar')
  expect(screen.getByRole('heading', { level: 1, name: 'Balón de Oro' })).toBeVisible()
})

test('tras entrar se vuelve a la ruta que se pidió', () => {
  const { set } = renderApp('/unirse/abc?origen=whatsapp', { status: 'signedOut' })
  act(() => set(signedIn))
  expect(currentPath()).toBe('/unirse/abc?origen=whatsapp')
})

test('mientras se comprueba la sesión no se enseña ni la app ni la pantalla de entrar', () => {
  renderApp('/entrar', { status: 'loading' })
  expect(screen.getByText('Entrando…')).toBeVisible()
  expect(screen.queryByRole('heading')).not.toBeInTheDocument()
})

test('con sesión, la portada enseña con qué email se ha entrado', () => {
  renderApp('/', signedIn)
  expect(screen.getByText('dani@example.com')).toBeVisible()
})

test('con sesión, la pantalla de entrar lleva a la portada', () => {
  renderApp('/entrar', signedIn)
  expect(currentPath()).toBe('/')
})

test('una ruta que no existe lo dice y ofrece volver', () => {
  renderApp('/no-existe', signedIn)
  expect(screen.getByRole('heading', { name: 'Esta página no existe' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'Ir al inicio' })).toHaveAttribute('href', '/')
})

test('cerrar sesión lleva a entrar, y quien entre después empieza en la portada', async () => {
  const { set } = renderApp('/', signedIn)
  await userEvent.click(screen.getByRole('button', { name: 'Cerrar sesión' }))
  expect(currentPath()).toBe('/entrar')
  expect(sessionStorage).toHaveLength(0)

  act(() => set(signedIn))
  expect(currentPath()).toBe('/')
})

test('la política de privacidad se lee sin entrar', () => {
  renderApp('/privacidad', { status: 'signedOut' })
  expect(currentPath()).toBe('/privacidad')
  expect(screen.getByRole('heading', { level: 1, name: 'Privacidad' })).toBeVisible()
  expect(screen.getByRole('link', { name: 'balondeoro.pachanga@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:balondeoro.pachanga@gmail.com',
  )
})

test('desde la pantalla de entrar se llega a la política de privacidad y se vuelve', async () => {
  renderApp('/entrar', { status: 'signedOut' })
  await userEvent.click(screen.getByRole('link', { name: 'Privacidad' }))
  expect(currentPath()).toBe('/privacidad')
  await userEvent.click(screen.getByRole('link', { name: 'Volver al inicio' }))
  expect(currentPath()).toBe('/entrar')
})
