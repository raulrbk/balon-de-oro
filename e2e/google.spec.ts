import { expect, test } from '@playwright/test'

// El Supabase local tiene unas claves de Google inventadas: se comprueba el viaje de ida y la
// vuelta tras cancelar. Entrar de verdad con Google se prueba a mano en la web publicada.
test('el botón lleva a Google y cancelar allí vuelve con una explicación', async ({ page }) => {
  // Supabase responde con un salto a Google. Se lee a dónde va y se corta ahí, sin llamar a Google
  await page.route('**/auth/v1/authorize**', async (route) => {
    const response = await route.fetch({ maxRedirects: 0 })
    await route.fulfill({ contentType: 'text/plain', body: response.headers()['location'] ?? '' })
  })

  await page.goto('/entrar')
  await page.getByRole('button', { name: 'Entrar con Google' }).click()
  await expect(page.locator('body')).toContainText('https://accounts.google.com/')

  const google = new URL(await page.locator('body').innerText())
  expect(google.searchParams.get('prompt')).toBe('select_account')

  // Es la misma dirección a la que vuelve Google cuando alguien cancela
  const state = google.searchParams.get('state')
  await page.goto(`http://127.0.0.1:54321/auth/v1/callback?error=access_denied&state=${state}`)
  await expect(page).toHaveURL('/entrar')
  await expect(page.getByRole('alert')).toContainText('No has terminado de entrar con Google')
})
