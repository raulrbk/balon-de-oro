import { randomUUID } from 'node:crypto'
import { expect, type Browser, type Page } from '@playwright/test'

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

/** Otra persona, con su propio móvil */
export async function newPerson(browser: Browser): Promise<Page> {
  return (await browser.newContext()).newPage()
}

/** Entra con una cuenta nueva y crea un grupo. Acaba en la pantalla del grupo */
export async function createGroup(page: Page, group: string, myName: string) {
  await page.goto('/')
  await signIn(page, newEmail())
  await page.getByRole('link', { name: 'Crear un grupo' }).click()
  await page.getByLabel('Nombre del grupo').fill(group)
  await page.getByLabel('Tu nombre').fill(myName)
  await page.getByRole('button', { name: 'Crear grupo' }).click()
  await expect(page.getByRole('heading', { name: group })).toBeVisible()
}

/** El enlace que va dentro del mensaje de un botón de WhatsApp */
export async function linkInWhatsApp(page: Page, button: string): Promise<string> {
  const href = await page.getByRole('link', { name: button }).getAttribute('href')
  const message = new URL(href!).searchParams.get('text')!
  return message.slice(message.indexOf('http'))
}
