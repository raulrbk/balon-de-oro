import { expect, test, type Browser } from '@playwright/test'
import { newEmail, signIn } from './helpers'

/** Otra persona, con su propio móvil */
async function newPerson(browser: Browser) {
  const context = await browser.newContext()
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  return context.newPage()
}

test('de crear un grupo a expulsar a alguien, con tres personas', async ({ browser }) => {
  const [ana, beto, extrano] = await Promise.all([
    newPerson(browser),
    newPerson(browser),
    newPerson(browser),
  ])

  // Ana crea el grupo e invita
  await ana.goto('/')
  await signIn(ana, newEmail())
  await ana.getByRole('link', { name: 'Crear un grupo' }).click()
  await ana.getByLabel('Nombre del grupo').fill('Los del jueves')
  await ana.getByLabel('Tu nombre').fill('Ana')
  await ana.getByRole('button', { name: 'Crear grupo' }).click()
  await expect(ana.getByRole('heading', { name: 'Los del jueves' })).toBeVisible()
  const groupUrl = ana.url()

  await ana.getByRole('button', { name: 'Crear enlace de invitación' }).click()
  const whatsApp = await ana
    .getByRole('link', { name: 'Invitar por WhatsApp' })
    .getAttribute('href')
  const message = new URL(whatsApp!).searchParams.get('text')!
  const inviteLink = message.slice(message.indexOf('http'))

  // Beto toca el enlace sin haber entrado nunca y acaba en el grupo
  await beto.goto(inviteLink)
  await signIn(beto, newEmail())
  await expect(beto.getByRole('heading', { name: 'Los del jueves' })).toBeVisible()
  await beto.getByLabel('Tu nombre').fill('Beto')
  await beto.getByRole('button', { name: 'Unirme' }).click()
  await expect(beto).toHaveURL(groupUrl)
  await expect(beto.getByRole('link', { name: 'Beto (tú)' })).toBeVisible()
  await expect(beto.getByText(/WhatsApp/)).toBeHidden()

  // Volver a tocar el enlace lleva al grupo, sin duplicar
  await beto.goto(inviteLink)
  await expect(beto).toHaveURL(groupUrl)
  await expect(beto.getByRole('region', { name: 'Plantilla' }).getByRole('listitem')).toHaveCount(2)

  // Alguien sin invitación no ve el grupo ni con la dirección exacta
  await extrano.goto(groupUrl)
  await signIn(extrano, newEmail())
  await expect(extrano.getByRole('heading', { name: 'No puedes ver este grupo' })).toBeVisible()

  // Ana expulsa a Beto, que pierde el acceso y no puede volver con el enlace
  await ana.getByRole('link', { name: 'Ajustes' }).click()
  await ana.reload()
  await ana.getByRole('button', { name: 'Expulsar a Beto' }).click()
  await ana.getByRole('button', { name: 'Sí, expulsar' }).click()
  await expect(ana.getByRole('button', { name: 'Readmitir a Beto' })).toBeVisible()

  await beto.goto(groupUrl)
  await expect(beto.getByRole('heading', { name: 'No puedes ver este grupo' })).toBeVisible()
  await beto.goto(inviteLink)
  await expect(beto.getByRole('heading', { name: 'No puedes volver a entrar' })).toBeVisible()

  // Anulado el enlace, ya no sirve para nadie
  await ana.getByRole('button', { name: 'Anular el enlace' }).click()
  await ana.getByRole('button', { name: 'Sí, anular' }).click()
  await expect(ana.getByRole('heading', { name: 'Enlace de invitación' })).toBeHidden()
  await extrano.goto(inviteLink)
  await expect(extrano.getByRole('heading', { name: 'Este enlace ya no sirve' })).toBeVisible()
})
