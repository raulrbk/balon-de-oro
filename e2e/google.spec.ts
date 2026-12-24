import { expect, test } from '@playwright/test'

// El Supabase local tiene unas claves de Google inventadas: se comprueba el viaje de ida y la
// vuelta tras cancelar. Entrar de verdad con Google se prueba a mano en la web publicada.
test('el botón lleva a Google y cancelar allí vuelve con una explicación', async ({ page }) => {
  let state: string | null = null
  await page.route('https://accounts.google.com/**', async (route) => {
    state = new URL(route.request().url()).searchParams.get('state')
    await route.fulfill({ body: 'Google de mentira' })
  })

  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Entrar con Google' }).click()
  await expect(page.getByText('Google de mentira')).toBeVisible()

  // Es la misma dirección a la que vuelve Google cuando alguien cancela
  await page.goto(`http://127.0.0.1:54321/auth/v1/callback?error=access_denied&state=${state}`)
  await expect(page).toHaveURL('/entrar')
  await expect(page.getByRole('alert')).toContainText('No has terminado de entrar con Google')
})
