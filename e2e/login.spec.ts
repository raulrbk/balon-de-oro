import { expect, test } from '@playwright/test'
import { newEmail, signIn } from './helpers'

const inside = 'Aún no estás en ningún grupo'

test('se entra con un código y la sesión sigue tras recargar y en otra pestaña', async ({
  page,
  context,
}) => {
  const email = newEmail()
  await page.goto('/')
  await signIn(page, email)

  await expect(page.getByRole('heading', { name: inside })).toBeVisible()
  await expect(page.getByText(email)).toBeVisible()

  await page.reload()
  await expect(page.getByRole('heading', { name: inside })).toBeVisible()

  await page.close()
  const reopened = await context.newPage()
  await reopened.goto('/')
  await expect(reopened.getByRole('heading', { name: inside })).toBeVisible()
})

test('quien llega por un enlace vuelve a él después de entrar', async ({ page }) => {
  await page.goto('/unirse/abc?origen=whatsapp')
  await expect(page).toHaveURL('/entrar')
  await signIn(page, newEmail())

  await expect(page).toHaveURL('/unirse/abc?origen=whatsapp')
})

test('el enlace se recuerda aunque el móvil descarte la pestaña al ir a mirar el correo', async ({
  page,
  context,
}) => {
  await page.goto('/unirse/abc')
  await expect(page).toHaveURL('/entrar')
  await page.close()

  const reopened = await context.newPage()
  await reopened.goto('/entrar')
  await signIn(reopened, newEmail())
  await expect(reopened).toHaveURL('/unirse/abc')
})

test('un código incorrecto no deja entrar y dice qué hacer', async ({ page }) => {
  await page.goto('/entrar')
  await page.getByLabel('Tu email').fill(newEmail())
  await page.getByRole('button', { name: 'Enviar código' }).click()
  await page.getByLabel('Código de 6 cifras').fill('000000')
  await page.getByRole('button', { name: 'Entrar' }).click()

  await expect(page.getByRole('alert')).toContainText('no es correcto o ha caducado')
  await expect(page).toHaveURL('/entrar')
})

test('tras cerrar sesión, "atrás" no enseña ninguna pantalla interior', async ({ page }) => {
  await page.goto('/unirse/abc')
  await signIn(page, newEmail())
  await page.getByRole('link', { name: 'Ir al inicio' }).click()
  await page.getByRole('button', { name: 'Cerrar sesión' }).click()
  await expect(page).toHaveURL('/entrar')

  await page.goBack()
  await expect(page.getByLabel('Tu email')).toBeVisible()
  await expect(page).toHaveURL('/entrar')
})
