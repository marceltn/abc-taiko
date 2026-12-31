import { test, expect, type TaikoPage } from './fixtures'

const box = async (locator: ReturnType<TaikoPage['page']['locator']>) => {
  const result = await locator.boundingBox()
  expect(result, `${locator} is on the page`).not.toBeNull()
  return result!
}

test('shows the page with its styles', async ({ taiko, page }) => {
  await expect(page.getByText('abc taiko', { exact: true })).toBeVisible()
  await expect(taiko.title).toBeVisible()
  await expect(taiko.kuden).toBeVisible()
  await expect(page.getByRole('link', { name: /^What is kuden/ })).toBeVisible()

  // The theme colour: without it, the MUI styles did not load.
  await expect(page.getByRole('banner')).toHaveCSS('background-color', 'rgb(85, 108, 214)')
})

test('stacks the title, the kuden and the score without overlap', async ({ taiko, page }) => {
  await taiko.kuden.fill('don kon don kon '.repeat(12))
  await taiko.expectScore(Array(12).fill('c A c A |').join(' '))
  // While writing, the page scrolls to the last note and the kuden stays on top.
  await taiko.kuden.blur()
  await page.evaluate(() => window.scrollTo(0, 0))

  const blocks = [
    page.getByRole('banner'),
    taiko.title,
    taiko.kuden,
    taiko.score,
    page.getByRole('link', { name: /^What is kuden/ }),
  ]
  for (let i = 1; i < blocks.length; i++) {
    const above = await box(blocks[i - 1])
    const below = await box(blocks[i])
    expect(below.y, `${blocks[i]} starts below ${blocks[i - 1]}`).toBeGreaterThanOrEqual(
      above.y + above.height
    )
  }
})

test('fits the whole score on the screen', async ({ taiko, page, isMobile }) => {
  // Two lines, so that only the width can put a note off the screen.
  const measures = isMobile ? 4 : 8
  await taiko.kuden.fill('don kon don kon '.repeat(measures))
  await taiko.expectScore(Array(measures).fill('c A c A |').join(' '))

  // Also catches notes cut by a parent element. No scrolling to the note first:
  // that would move a cut score and hide the problem. 0.99 allows for rounding.
  for (const symbol of await taiko.score.locator('g[data-name="note"], g[data-name="bar"]').all()) {
    await expect(symbol).toBeInViewport({ ratio: 0.99 })
  }

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(overflow, 'sideways scroll').toBe(0)
})

test('shows the help beside the score only on wide screens', async ({ taiko, page, isMobile }) => {
  await taiko.kuden.fill('don')
  await taiko.expectScore('c')
  const images = page.getByRole('img', { name: /^music notation/, includeHidden: true })
  await expect(images).toHaveCount(10)

  for (const image of await images.all()) {
    if (isMobile) {
      await expect(image).toBeHidden()
    } else {
      await expect(image).toBeVisible()
      const score = await box(taiko.score)
      expect((await box(image)).x).toBeGreaterThanOrEqual(score.x + score.width)
    }
  }
})

test('has a tab icon that loads', async ({ taiko, page }) => {
  await expect(taiko.kuden).toBeVisible()
  const href = await page.locator('link[rel~="icon"]').getAttribute('href')
  const response = await page.request.get(href!)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toBe('image/png')
})
