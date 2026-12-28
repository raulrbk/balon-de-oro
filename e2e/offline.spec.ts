import { expect, test, type Page } from '@playwright/test'
import { newEmail, signIn } from './helpers'

const SESSION_KEY = 'balon-de-oro-sesion'
const inside = 'Aún no estás en ningún grupo'

/** Adelanta el reloj de la página a saltos hasta que ocurre lo que se espera */
async function runClockUntil(page: Page, event: Promise<unknown>) {
  let done = false
  const finished = event.then(() => {
    done = true
  })
  while (!done) {
    await page.clock.runFor(1_000)
    await Promise.race([finished, new Promise((resolve) => setTimeout(resolve, 50))])
  }
}

function hasFreshToken(key: string) {
  const session = JSON.parse(localStorage.getItem(key)!) as { expires_at: number }
  return session.expires_at * 1000 > Date.now()
}

test('sin red y con el token caducado se sigue dentro, y al volver se renueva solo', async ({
  page,
}) => {
  await page.goto('/')
  await signIn(page, newEmail())
  await expect(page.getByRole('heading', { name: inside })).toBeVisible()

  // Como si se abriera la app horas después, sin poder llegar a Supabase
  await page.evaluate((key) => {
    const session = JSON.parse(localStorage.getItem(key)!) as { expires_at: number }
    session.expires_at = Math.floor(Date.now() / 1000) - 3600
    localStorage.setItem(key, JSON.stringify(session))
  }, SESSION_KEY)
  await page.route('**/auth/v1/**', (route) => route.abort('internetdisconnected'))
  // Reloj de mentira: Supabase reintenta durante unos 30 s antes de rendirse
  await page.clock.install()
  await page.reload()
  await expect(page.getByText('Cargando…')).toBeVisible()

  const gaveUp = page.waitForEvent('console', (message) =>
    message.text().includes('AuthRetryableFetchError'),
  )
  await runClockUntil(page, gaveUp)
  // No se echa a nadie ni se habla de permisos: se dice que es cosa de la red
  await expect(page.getByRole('alert')).toContainText('comprobar tu sesión')
  await expect(page).toHaveURL('/')

  await page.unroute('**/auth/v1/**')
  await runClockUntil(
    page,
    page.waitForResponse((response) => response.url().includes('grant_type=refresh_token')),
  )
  await expect.poll(() => page.evaluate(hasFreshToken, SESSION_KEY)).toBe(true)
  // La pantalla se recupera sola, sin tocar "Reintentar"
  await expect(page.getByRole('heading', { name: inside })).toBeVisible()
})

test('perder la red avisa sin sacar a nadie de la app', async ({ page, context }) => {
  await page.goto('/')
  await signIn(page, newEmail())
  await expect(page.getByRole('heading', { name: inside })).toBeVisible()

  await context.setOffline(true)
  await expect(page.getByText('Sin conexión')).toBeVisible()
  await expect(page.getByRole('heading', { name: inside })).toBeVisible()

  await context.setOffline(false)
  await expect(page.getByText('Sin conexión')).toBeHidden()
})
