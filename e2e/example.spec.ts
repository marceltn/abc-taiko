import type { Page } from '@playwright/test'
import { test, expect, type TaikoPage } from './fixtures'
import { EXAMPLE_SONG } from '../components/song/exampleSong'

const sections = [...EXAMPLE_SONG.kuden.matchAll(/^\[(.+)\]$/gm)].map((match) => match[1])

const expectExample = async (taiko: TaikoPage) => {
  await expect(taiko.title).toHaveValue(EXAMPLE_SONG.title)
  await expect(taiko.kuden).toHaveValue(EXAMPLE_SONG.kuden)
  await expect(taiko.tempo).toHaveValue(String(EXAMPLE_SONG.tempo))
  await expect(taiko.score.locator('[data-name="part"]')).toHaveText(sections)
}

const openFromEditor = (page: Page) => page.getByRole('button', { name: 'Example song', exact: true }).click()

test('opens the example without losing the song being written', async ({ taiko, page }) => {
  await taiko.title.fill('Matsuri')
  await taiko.kuden.fill('don kon')
  await openFromEditor(page)
  await expectExample(taiko)

  await page.getByRole('button', { name: 'Back to my song' }).click()
  await expect(taiko.title).toHaveValue('Matsuri')
  await expect(taiko.kuden).toHaveValue('don kon')
  await taiko.expectScore('c A')
  await expect(page.getByRole('button', { name: 'Back to my song' })).toBeHidden()

  // Opening it again does not make a second copy, and both survive a reload.
  await openFromEditor(page)
  await expectExample(taiko)
  await taiko.reload()
  await expectExample(taiko)
  await page.getByRole('button', { name: 'Songs', exact: true }).click()
  const items = page.getByRole('list', { name: 'Songs' }).getByRole('listitem')
  await expect(items).toHaveCount(2)
  await expect(items.filter({ hasText: 'Matsuri' })).toHaveCount(1)
})

test('an example that was changed is kept, and opens clean again', async ({ taiko, page }) => {
  await openFromEditor(page)
  await expectExample(taiko)
  // Nothing was being written, and the example itself needs no backup.
  await expect(page.getByRole('button', { name: 'Back to my song' })).toBeHidden()
  await expect(page.getByText('only in this browser')).toBeHidden()

  await taiko.kuden.fill('don')
  await expect(page.getByText('1 song is only in this browser')).toBeVisible()
  await openFromEditor(page)
  await expectExample(taiko)
  await page.getByRole('button', { name: 'Back to my song' }).click()
  await expect(taiko.kuden).toHaveValue('don')
})

test('the guide explains sections and opens the example on a phone', async ({ taiko, page, isMobile }) => {
  test.skip(!isMobile, 'wide screens show the guide beside the score')
  await taiko.kuden.fill('kon')
  await page.getByRole('button', { name: 'Note guide', exact: true }).tap()
  const guide = page.getByRole('dialog', { name: 'Note guide' })
  await guide.getByText('[Part A]').scrollIntoViewIfNeeded()
  await expect(guide.getByText('[Part A]')).toBeInViewport({ ratio: 0.99 })
  await guide.getByRole('button', { name: 'Open the example song' }).tap()
  await expect(guide).toBeHidden()
  await expectExample(taiko)
  await page.getByRole('button', { name: 'Back to my song' }).tap()
  await expect(taiko.kuden).toHaveValue('kon')
})

test('the instructions for sections are at the top beside the score', async ({ taiko, page, isMobile }) => {
  test.skip(isMobile, 'phones have them in the note guide')
  await expect(taiko.score).toBeAttached()
  await expect(page.getByText('[Part A]')).toBeInViewport({ ratio: 1 })
})

test('the guide offers the example only in the editor', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'wide screens have no guide on the other pages')
  await page.goto('/play')
  await page.getByRole('button', { name: 'Note guide', exact: true }).tap()
  await expect(page.getByRole('dialog').getByText('[Part A]')).toBeAttached()
  await expect(page.getByRole('button', { name: 'Open the example song' })).toHaveCount(0)
})
