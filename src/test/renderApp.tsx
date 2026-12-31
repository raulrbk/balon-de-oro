import { render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import App from '../app/App'
import type { AuthState } from '../features/identity/auth'
import { fakeAuth } from './fakeAuth'
import { fakeGroups } from './fakeGroups'

export const signedIn = {
  status: 'signedIn',
  userId: 'u1',
  email: 'dani@example.com',
} satisfies AuthState

function Path() {
  const { pathname, search } = useLocation()
  return <p data-testid="ruta">{pathname + search}</p>
}

export const currentPath = () => screen.getByTestId('ruta').textContent

/** La app entera, en una ruta y con una sesión, sin red */
export function renderApp(path: string, state: AuthState = signedIn, groups = fakeGroups()) {
  const { auth, set } = fakeAuth(state)
  const { unmount } = render(
    <MemoryRouter initialEntries={[path]}>
      <App auth={auth} groups={groups} />
      <Path />
    </MemoryRouter>,
  )
  return { auth, set, groups, unmount }
}
