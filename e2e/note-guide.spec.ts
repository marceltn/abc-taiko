import { test, expect } from './fixtures'

const spellings = [
  'Donnn Konnn Cannn Rannn',
  'Donn Konn Cann Rann',
  'Don Kon Can Ran',
  'Do Ko Ca Ra',
  'D K C R',
  'D/2 K/2 C/2 R/2',
  'D/4 K/4 C/4 R/4',
  'm',
  'su',
  's',
]

test.describe('on a phone', () => {
  test.skip(({ isMobile }) => !isMobile, 'wide screens show the help beside the score')

  test('opens the note guide in one tap and reads it whole', async ({ taiko, page }) => {
    await taiko.kuden.fill('don kon')
    await taiko.expectScore('c A')
    // Not by role: an open dialog hides the page behind it from role queries.
    const paper = page.locator('#paper')
    const before = await paper.boundingBox()

    await page.getByRole('button', { name: 'Note guide', exact: true }).tap()
    const guide = page.getByRole('dialog', { name: 'Note guide' })
    await expect(guide).toBeVisible()

    // Every note is on screen at once, without scrolling.
    const images = guide.getByRole('img', { name: /^music notation/ })
    await expect(images).toHaveCount(spellings.length)
    for (let i = 0; i < spellings.length; i++) {
      const text = guide.getByText(spellings[i], { exact: true })
      await expect(text).toBeInViewport({ ratio: 0.99 })
      await expect(images.nth(i)).toBeInViewport({ ratio: 0.99 })
      // The picture belongs to the spelling on the same line.
      await expect(text.getByRole('img')).toHaveCount(1)
    }

    // The kuden stays in sight above it, and the score has not moved.
    const guideBox = (await guide.boundingBox())!
    const kudenBox = (await taiko.kuden.boundingBox())!
    expect(kudenBox.y + kudenBox.height).toBeLessThanOrEqual(guideBox.y)
    expect(await paper.boundingBox()).toEqual(before)

    await guide.getByRole('button', { name: 'Close note guide' }).tap()
    await expect(guide).toBeHidden()
    await taiko.kuden.fill('don kon can')
    await taiko.expectScore('c A xc')
  })

  test('closes the note guide with a tap outside it', async ({ page, taiko }) => {
    await page.getByRole('button', { name: 'Note guide', exact: true }).tap()
    const guide = page.getByRole('dialog', { name: 'Note guide' })
    await expect(guide).toBeVisible()
    await page.touchscreen.tap(20, 20)
    await expect(guide).toBeHidden()
    await expect(taiko.kuden).toBeVisible()
  })

  test('keeps the note guide in reach while a long kuden is typed', async ({ taiko, page }) => {
    await taiko.kuden.fill('don kon don kon\n'.repeat(120))
    await expect(taiko.score.locator('g[data-name="bar"]')).toHaveCount(120)
    await page.evaluate(() => window.scrollTo(0, 900))
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(500)
    await expect(page.getByRole('button', { name: 'Note guide', exact: true })).toBeInViewport({ ratio: 1 })
  })

  test('scrolls to the last note with the phone on its side', async ({ page, taiko }) => {
    await expect(taiko.kuden).toBeVisible()
    await page.setViewportSize({ width: 700, height: 320 })
    await page.getByRole('button', { name: 'Note guide', exact: true }).tap()
    const guide = page.getByRole('dialog', { name: 'Note guide' })
    const last = guide.getByText('s', { exact: true })
    await last.scrollIntoViewIfNeeded()
    await expect(last).toBeInViewport({ ratio: 0.99 })
    await expect(guide.getByRole('button', { name: 'Close note guide' })).toBeInViewport({ ratio: 1 })
  })
})

test('has no note guide button on wide screens', async ({ taiko, page, isMobile }) => {
  test.skip(isMobile, 'phones have the button')
  await expect(taiko.score).toBeAttached()
  await expect(page.getByRole('button', { name: 'Note guide', includeHidden: true })).toBeHidden()
})
