import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { fakeAuth } from '../../test/fakeAuth'
import type { AuthState } from './auth'
import type { AuthProblem } from './problems'
import { AuthContext } from './session'
import SignInPage from './SignInPage'

function renderPage(state: AuthState = { status: 'signedOut' }) {
  const { auth } = fakeAuth(state)
  const view = render(
    <AuthContext value={auth}>
      <MemoryRouter>
        <SignInPage />
      </MemoryRouter>
    </AuthContext>,
  )
  return { auth, view }
}

const emailField = () => screen.getByRole('textbox', { name: 'Tu email' })
const codeField = () => screen.getByRole('textbox', { name: 'Código de 6 cifras' })
const button = (name: string | RegExp) => screen.getByRole('button', { name })

async function askForCode(email = 'dani@example.com') {
  await userEvent.type(emailField(), email)
  await userEvent.click(button('Enviar código'))
}

beforeEach(() => sessionStorage.clear())
afterEach(() => vi.useRealTimers())

test('pide el código con el email limpio y pasa a la pantalla del código', async () => {
  const { auth } = renderPage()
  await askForCode('  Dani@Example.com ')

  expect(auth.sendCode).toHaveBeenCalledWith('dani@example.com')
  expect(screen.getByText('dani@example.com')).toBeVisible()
  expect(codeField()).toHaveFocus()
})

test('un email mal escrito se explica sin enviar nada', async () => {
  const { auth } = renderPage()
  await askForCode('dani@example')

  expect(screen.getByRole('alert')).toHaveTextContent('Revisa el email')
  expect(emailField()).toBeInvalid()
  expect(auth.sendCode).not.toHaveBeenCalled()
})

test.each<[AuthProblem, string]>([
  ['offline', 'No hay conexión'],
  ['tooMany', 'Espera unos minutos'],
  ['unknown', 'Prueba otra vez'],
])('si falla el envío (%s), dice qué hacer y deja repetir', async (problem, message) => {
  const { auth } = renderPage()
  auth.sendCode.mockResolvedValueOnce(problem)
  await askForCode()

  expect(screen.getByRole('alert')).toHaveTextContent(message)
  expect(button('Enviar código')).toBeEnabled()
})

test('entra con el código, aunque se pegue con espacios', async () => {
  const { auth } = renderPage()
  await askForCode()
  await userEvent.click(codeField())
  await userEvent.paste(' 123 456 ')
  await userEvent.click(button('Entrar'))

  expect(auth.verifyCode).toHaveBeenCalledWith('dani@example.com', '123456')
})

test('un código a medias no se envía', async () => {
  const { auth } = renderPage()
  await askForCode()
  await userEvent.type(codeField(), '123{Enter}')

  expect(screen.getByRole('alert')).toHaveTextContent('6 cifras')
  expect(auth.verifyCode).not.toHaveBeenCalled()
})

test('un código incorrecto o caducado lo dice y deja pedir otro', async () => {
  const { auth } = renderPage()
  auth.verifyCode.mockResolvedValueOnce('wrongCode')
  await askForCode()
  await userEvent.type(codeField(), '123456{Enter}')

  expect(screen.getByRole('alert')).toHaveTextContent('no es correcto o ha caducado')
  expect(button(/Enviar otro/)).toBeInTheDocument()
})

test('para pedir otro código hay que esperar 60 segundos', async () => {
  vi.useFakeTimers()
  const { auth } = renderPage()
  fireEvent.change(emailField(), { target: { value: 'dani@example.com' } })
  await act(async () => fireEvent.click(button('Enviar código')))
  expect(button('Enviar otro en 60 s')).toBeDisabled()

  act(() => vi.advanceTimersByTime(59_000))
  expect(button('Enviar otro en 1 s')).toBeDisabled()

  act(() => vi.advanceTimersByTime(1_000))
  await act(async () => fireEvent.click(button('Enviar otro')))
  expect(auth.sendCode).toHaveBeenCalledTimes(2)
  expect(button('Enviar otro en 60 s')).toBeDisabled()
})

test('si el móvil recarga la app al ir a mirar el correo, sigue pidiendo el código', async () => {
  const { view } = renderPage()
  await askForCode()
  view.unmount()
  renderPage()

  expect(codeField()).toBeVisible()
  expect(screen.getByText('dani@example.com')).toBeVisible()
})

test('se puede cambiar el email', async () => {
  renderPage()
  await askForCode()
  await userEvent.click(button('Cambiar email'))

  expect(emailField()).toHaveValue('dani@example.com')
})

test('el botón de Google empieza el acceso', async () => {
  const { auth } = renderPage()
  await userEvent.click(button('Entrar con Google'))
  expect(auth.signInWithGoogle).toHaveBeenCalledOnce()
})

test('si no se puede ir a Google, dice por qué', async () => {
  const { auth } = renderPage()
  auth.signInWithGoogle.mockResolvedValueOnce('offline')
  await userEvent.click(button('Entrar con Google'))
  expect(screen.getByRole('alert')).toHaveTextContent('No hay conexión')
})

test('al cancelar en Google se explica y se ofrecen las dos formas de entrar', () => {
  renderPage({ status: 'signedOut', problem: 'googleCancelled' })
  expect(screen.getByRole('alert')).toHaveTextContent('No has terminado de entrar con Google')
  expect(button('Entrar con Google')).toBeEnabled()
  expect(emailField()).toBeVisible()
})
