import { expect, test, type Page } from '@playwright/test'
import { createGroup, linkInWhatsApp, newEmail, newPerson, signIn } from './helpers'

const SECRET_PLACE = 'GPS 41.3851 2.1734'
const STORAGE = 'http://127.0.0.1:54321/storage/v1/object'

/** Una foto dibujada, con el lugar escondido dentro como en las de un móvil. No sale nadie real */
async function photoWithPlace(page: Page): Promise<Buffer> {
  const data = await page.evaluate(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 1200
    const context = canvas.getContext('2d')!
    context.fillStyle = '#88aacc'
    context.fillRect(0, 0, 900, 1200)
    context.fillStyle = '#cc8866'
    context.arc(450, 400, 200, 0, Math.PI * 2)
    context.fill()
    return canvas.toDataURL('image/jpeg').split(',')[1]!
  })
  const jpeg = Buffer.from(data, 'base64')
  const place = Buffer.from(`Exif\0\0${SECRET_PLACE}`)
  const header = Buffer.from([0xff, 0xe1, 0, place.length + 2])
  return Buffer.concat([jpeg.subarray(0, 2), header, place, jpeg.subarray(2)])
}

/** Mueve los dedos sobre el centro de la carta, de unas posiciones a otras, como en un móvil */
async function touchCard(page: Page, from: [number, number][], to: [number, number][]) {
  const box = (await page.getByRole('group', { name: /Encuadre de la foto/ }).boundingBox())!
  const device = await page.context().newCDPSession(page)
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', progress = 0) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : from.map(([x, y], id) => ({
              id,
              x: box.x + box.width / 2 + x + (to[id]![0] - x) * progress,
              y: box.y + box.height / 2 + y + (to[id]![1] - y) * progress,
            })),
    })
  await send('touchStart')
  for (const progress of [0.25, 0.5, 0.75, 1]) await send('touchMove', progress)
  await send('touchEnd')
}

const accessToken = (page: Page) =>
  page.evaluate(
    () =>
      (JSON.parse(localStorage.getItem('balon-de-oro-sesion')!) as { access_token: string })
        .access_token,
  )

test('la foto la ve el grupo, sin el lugar donde se hizo, y nadie de fuera', async ({
  browser,
}) => {
  const [ana, beto, extrano] = await Promise.all([
    newPerson(browser),
    newPerson(browser),
    newPerson(browser),
  ])
  await createGroup(ana, 'Los del jueves', 'Ana')
  const groupUrl = ana.url()

  const photo = await photoWithPlace(ana)
  expect(photo.includes(SECRET_PLACE)).toBe(true)
  await ana.getByRole('link', { name: 'Completar mi ficha' }).click()
  await ana
    .locator('input[type=file]')
    .setInputFiles({ name: 'yo.jpg', mimeType: 'image/jpeg', buffer: photo })
  await ana.getByRole('button', { name: 'Guardar foto' }).click({ timeout: 30_000 })
  await expect(ana.getByText('Cambiar foto')).toBeVisible()
  await ana.getByRole('link', { name: 'Volver al grupo' }).click()

  await ana.getByRole('button', { name: 'Crear enlace de invitación' }).click()
  await beto.goto(await linkInWhatsApp(ana, 'Invitar por WhatsApp'))
  await signIn(beto, newEmail())
  await beto.getByLabel('Tu nombre').fill('Beto')
  await beto.getByRole('button', { name: 'Unirme' }).click()
  await expect(beto).toHaveURL(groupUrl)

  const shown = await beto.locator('image').getAttribute('href')
  const response = await beto.request.get(shown!)
  expect(response.ok()).toBe(true)
  const uploaded = await response.body()
  expect(uploaded.length).toBeLessThan(512_000)
  expect(uploaded.includes(SECRET_PLACE)).toBe(false)

  // Con la dirección exacta: ni sin sesión, ni con la de alguien de fuera del grupo
  const path = new URL(shown!).pathname.split('/fotos/')[1]!
  expect((await beto.request.get(`${STORAGE}/public/fotos/${path}`)).ok()).toBe(false)
  await extrano.goto('/')
  await signIn(extrano, newEmail())
  await expect(extrano.getByRole('link', { name: 'Crear un grupo' })).toBeVisible()
  const asked = async (page: Page) =>
    page.request.get(`${STORAGE}/authenticated/fotos/${path}`, {
      headers: { authorization: `Bearer ${await accessToken(page)}` },
    })
  expect((await asked(beto)).ok()).toBe(true)
  expect((await asked(extrano)).ok()).toBe(false)
})

test('la foto se mueve con un dedo y se amplía con dos, sin mover la página', async ({ page }) => {
  await createGroup(page, 'Los del jueves', 'Ana')
  await page.getByRole('link', { name: 'Completar mi ficha' }).click()
  await page
    .locator('input[type=file]')
    .setInputFiles({ name: 'yo.jpg', mimeType: 'image/jpeg', buffer: await photoWithPlace(page) })
  const size = page.getByRole('slider', { name: 'Tamaño' })
  await expect(size).toBeVisible({ timeout: 30_000 })
  const place = () =>
    page
      .locator('image')
      .first()
      .evaluate((image) => ['x', 'y', 'width'].map((name) => Number(image.getAttribute(name))))
  const [x, y, width] = await place()

  await touchCard(page, [[0, 0]], [[20, 40]])
  const moved = await place()
  // La carta mide 224 puntos de ancho en pantalla y 100 en su dibujo
  expect(moved[0]).toBeCloseTo(x! + 20 / 2.24, 0)
  expect(moved[1]).toBeCloseTo(y! + 40 / 2.24, 0)
  expect(moved[2]).toBeCloseTo(width!, 1)
  expect(await page.evaluate(() => scrollY)).toBe(0)

  const before = Number(await size.inputValue())
  await touchCard(
    page,
    [
      [-20, 0],
      [20, 0],
    ],
    [
      [-40, 0],
      [40, 0],
    ],
  )
  expect((await place())[2]).toBeCloseTo(width! * 2, 0)
  expect(Number(await size.inputValue())).toBeGreaterThan(before)

  await page.getByRole('button', { name: 'Volver a centrarla' }).click()
  expect(await place()).toEqual([x, y, width])
  await page.getByRole('button', { name: 'Guardar foto' }).click()
  await expect(page.getByText('Cambiar foto')).toBeVisible()
})

test('un invitado se queda con su ficha con el enlace personal', async ({ browser }) => {
  const [ana, ruben, otra] = await Promise.all([
    newPerson(browser),
    newPerson(browser),
    newPerson(browser),
  ])
  await createGroup(ana, 'Los del jueves', 'Ana')
  await ana.getByRole('link', { name: 'Añadir invitado' }).click()
  await ana.getByLabel('Nombre').fill('Rubén')
  await ana.getByText('Portería').click()
  await ana.getByRole('button', { name: 'Añadir' }).click()
  await ana.getByRole('button', { name: 'Crear enlace personal' }).click()
  const link = await linkInWhatsApp(ana, 'Invitar a Rubén')

  await ruben.goto(link)
  await signIn(ruben, newEmail())
  await expect(ruben.getByText('En Los del jueves te guardan esta ficha')).toBeVisible()
  await ruben.getByRole('button', { name: 'Es mía' }).click()
  await expect(
    ruben.getByRole('list', { name: 'Portería' }).getByRole('link', { name: 'Rubén (tú)' }),
  ).toBeVisible()

  // El enlace ya está gastado
  await otra.goto(link)
  await signIn(otra, newEmail())
  await expect(otra.getByRole('heading', { name: 'Este enlace ya no sirve' })).toBeVisible()
})
