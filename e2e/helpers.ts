import { randomUUID } from 'node:crypto'
import { expect, type Page } from '@playwright/test'

const MAILPIT = 'http://127.0.0.1:54324/api/v1'

/** Un email distinto en cada test, para que no se mezclen los códigos */
export const newEmail = () => `e2e-${randomUUID()}@example.com`

/** Lee el último código que el Supabase local ha "enviado" a ese email */
async function readCode(email: string): Promise<string> {
  let code: string | undefined
  await expect
    .poll(async () => {
      const response = await fetch(`${MAILPIT}/search?query=${encodeURIComponent(`to:${email}`)}`)
      const { messages } = (await response.json()) as { messages: { Subject: string }[] }
      code = messages[0]?.Subject.match(/^\d{6}/)?.[0]
      return code
    }, 'no ha llegado el email con el código')
    .toBeDefined()
  return code!
}

export async function signIn(page: Page, email: string) {
  await page.getByLabel('Tu email').fill(email)
  await page.getByRole('button', { name: 'Enviar código' }).click()
  await page.getByLabel('Código de 6 cifras').fill(await readCode(email))
  await page.getByRole('button', { name: 'Entrar' }).click()
}
