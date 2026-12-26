import type { Locator, Page } from '@playwright/test'
import { test, expect } from './fixtures'

const LIGHT = 'rgb(255, 255, 255)'
const DARK = 'rgb(18, 18, 18)'

const choose = async (page: Page, name: string) => {
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('menuitemradio', { name, exact: true }).click()
  await expect(page.getByRole('menu')).toBeHidden()
}

// How far the colour of an element is from the page behind it, from 1 to 21, as
// WCAG measures it. 4.5 is the least for text.
const contrast = (locator: Locator, property: 'color' | 'fill', background: string) =>
  locator.evaluate(
    (element, [property, background]) => {
      const luminance = (color: string) => {
        const canvas = document.createElement('canvas').getContext('2d')!
        // Over the background, for colours that are partly transparent.
        for (const each of [background, color]) {
          canvas.fillStyle = each
          canvas.fillRect(0, 0, 1, 1)
        }
        const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map((value) => {
          const part = value / 255
          return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4
        })
        return 0.2126 * r + 0.7152 * g + 0.0722 * b
      }
      const color = getComputedStyle(element).getPropertyValue(property)
      const [dark, light] = [luminance(color), luminance(background)].sort((a, b) => a - b)
      return (light + 0.05) / (dark + 0.05)
    },
    [property, background] as const
  )

test('switches between light and dark, and keeps the choice', async ({ taiko, page }) => {
  const body = page.locator('body')
  await expect(body).toHaveCSS('background-color', LIGHT)

  await choose(page, 'Dark')
  await expect(body).toHaveCSS('background-color', DARK)
  await taiko.reload()
  await expect(body).toHaveCSS('background-color', DARK)
  await page.goto('/play')
  await expect(body).toHaveCSS('background-color', DARK)

  await choose(page, 'Light')
  await expect(body).toHaveCSS('background-color', LIGHT)
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByRole('menuitemradio', { name: 'Light' })).toBeChecked()
  await expect(page.getByRole('menuitemradio', { name: 'Dark' })).not.toBeChecked()
})

test('follows the device until a mode is chosen', async ({ taiko, page }) => {
  const body = page.locator('body')
  await expect(taiko.kuden).toBeVisible()
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect(body).toHaveCSS('background-color', DARK)

  await choose(page, 'Light')
  await expect(body).toHaveCSS('background-color', LIGHT)
  await taiko.reload()
  await expect(body).toHaveCSS('background-color', LIGHT)

  await choose(page, 'Same as device')
  await expect(body).toHaveCSS('background-color', DARK)
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(body).toHaveCSS('background-color', LIGHT)
})

test('opens in the right mode before the app starts', async ({ taiko, page }) => {
  await choose(page, 'Dark')
  await expect(taiko.kuden).toBeVisible()
  // Without the code of the app, only what the server sent can set the mode.
  await page.route('**/_next/static/**/*.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' }))
  await page.goto('/')
  await expect(page.locator('body')).toHaveCSS('background-color', DARK)
})

test('colours the bar of the browser like the page', async ({ taiko, page }) => {
  const colors = () =>
    page.locator('meta[name="theme-color"]').evaluateAll((all) => all.map((meta) => meta.getAttribute('content')))
  await expect(taiko.kuden).toBeVisible()
  await expect.poll(colors).toEqual(['#556cd6', '#556cd6'])
  await choose(page, 'Dark')
  await expect.poll(colors).toEqual(['#212121', '#212121'])
})

test('draws a score that can be read in the dark', async ({ taiko, page }) => {
  await choose(page, 'Dark')
  await taiko.title.fill('Matsuri')
  await taiko.kuden.fill('[Parte A]\ndon kon cann ran su m')
  await taiko.expectScore('c A <>c | xA z z')

  const marked = taiko.score.locator('.current-note')
  await expect(marked).toHaveCount(1)
  expect(await contrast(marked.locator('path').first(), 'fill', DARK)).toBeGreaterThan(4.5)

  await taiko.kuden.blur()
  await expect(marked).toHaveCount(0)
  const drawn = await taiko.score.locator('path, text').all()
  expect(drawn.length).toBeGreaterThan(10)
  for (const element of drawn) {
    expect(await contrast(element, 'fill', DARK), `${element}`).toBeGreaterThan(4.5)
  }
})

test('keeps the score black in light mode and on paper', async ({ taiko, page }) => {
  await taiko.kuden.fill('don kon')
  await taiko.kuden.blur()
  await taiko.expectScore('c A')
  const head = taiko.score.locator('.abcjs-notehead').first()
  await expect(head).toHaveCSS('fill', 'rgba(0, 0, 0, 0.87)')

  await choose(page, 'Dark')
  await expect(head).toHaveCSS('fill', LIGHT)
  await page.emulateMedia({ media: 'print' })
  await expect(head).toHaveCSS('fill', 'rgb(0, 0, 0)')
})

test('shows the pictures of the note guide in white', async ({ taiko, page, isMobile }) => {
  await expect(taiko.kuden).toBeVisible()
  await choose(page, 'Dark')
  if (isMobile) await page.getByRole('button', { name: 'Note guide', exact: true }).tap()
  const pictures = page.getByRole('img', { name: /^music notation/ })
  await expect(pictures).toHaveCount(10)
  for (const picture of await pictures.all()) {
    await expect(picture.locator('..')).toHaveCSS('filter', 'invert(1)')
  }
})

test('fits the settings in the top bar of a narrow phone', async ({ taiko, page, isMobile }) => {
  test.skip(!isMobile, 'wide screens have room')
  await expect(taiko.kuden).toBeVisible()
  await page.setViewportSize({ width: 375, height: 667 })
  await expect(page.getByRole('button', { name: 'Settings' })).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: 'Note guide', exact: true })).toBeInViewport({ ratio: 1 })
  const bar = (await page.getByRole('banner').boundingBox())!
  const name = (await page.getByText('abc taiko', { exact: true }).boundingBox())!
  // On one line.
  expect(name.height).toBeLessThan(40)
  expect(bar.width).toBe(375)
})
