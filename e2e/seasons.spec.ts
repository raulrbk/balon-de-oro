import { expect, test } from '@playwright/test'
import { createGroup, linkInWhatsApp, newEmail, newPerson, signIn } from './helpers'

test('un admin lleva la temporada y el resto del grupo la ve', async ({ browser }) => {
  const [ana, beto] = await Promise.all([newPerson(browser), newPerson(browser)])
  await createGroup(ana, 'Los del jueves', 'Ana')
  const groupUrl = ana.url()
  await ana.getByRole('button', { name: 'Crear enlace de invitación' }).click()
  await beto.goto(await linkInWhatsApp(ana, 'Invitar por WhatsApp'))
  await signIn(beto, newEmail())
  await beto.getByLabel('Tu nombre').fill('Beto')
  await beto.getByRole('button', { name: 'Unirme' }).click()
  await expect(beto.getByText('Aún no ha empezado la temporada')).toBeVisible()

  // Ana la empieza y sube el gol a 3
  await ana.getByRole('link', { name: 'Empezar la temporada' }).click()
  await ana.getByLabel('Nombre de la temporada').fill('Primera')
  await ana.getByRole('button', { name: 'Empezar la temporada' }).click()
  await expect(ana.getByRole('heading', { level: 1, name: 'Primera' })).toBeVisible()
  await expect(ana.getByText('8 puntos')).toBeVisible()
  await ana.getByRole('link', { name: 'Cambiar nombre y puntos' }).click()
  await ana.getByRole('button', { name: 'Subir Gol', exact: true }).click()
  await ana.getByRole('button', { name: 'Guardar' }).click()
  await expect(ana.getByText('10 puntos')).toBeVisible()

  // Beto ve los puntos nuevos, sin poder tocarlos
  await beto.reload()
  await beto.getByRole('link', { name: 'Cómo se puntúa' }).click()
  await expect(beto.getByText('10 puntos')).toBeVisible()
  await expect(beto.getByRole('button', { name: 'Cerrar la temporada' })).toBeHidden()
  await beto.goto(`${groupUrl}/temporada/editar`)
  await expect(beto).toHaveURL(`${groupUrl}/temporada`)

  // Ana la cierra y empieza otra, que conserva los puntos
  await ana.getByRole('button', { name: 'Cerrar la temporada' }).click()
  await ana.getByRole('button', { name: 'Sí, cerrar' }).click()
  await ana.getByLabel('Nombre de la temporada').fill('Segunda')
  await ana.getByRole('button', { name: 'Empezar la temporada' }).click()
  await expect(ana.getByRole('heading', { level: 1, name: 'Segunda' })).toBeVisible()
  await expect(ana.getByText('10 puntos').first()).toBeVisible()
  await expect(ana.getByRole('heading', { name: 'Temporadas anteriores' })).toBeVisible()
  await expect(ana.getByText('Primera')).toBeVisible()

  // Otro grupo suyo no hereda nada
  await ana.goto('/grupos/nuevo')
  await ana.getByLabel('Nombre del grupo').fill('Los del martes')
  await ana.getByLabel('Tu nombre').fill('Ana')
  await ana.getByRole('button', { name: 'Crear grupo' }).click()
  await expect(ana.getByRole('heading', { level: 1, name: 'Los del martes' })).toBeVisible()
  await expect(ana.getByRole('link', { name: 'Empezar la temporada' })).toBeVisible()
})
