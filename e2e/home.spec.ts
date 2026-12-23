import { expect, test } from '@playwright/test'

test('la home carga en el móvil sin errores', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })

  await page.goto('/')

  await expect(page.getByRole('heading', { level: 1, name: 'Balón de Oro' })).toBeVisible()
  expect(errors).toEqual([])
})
