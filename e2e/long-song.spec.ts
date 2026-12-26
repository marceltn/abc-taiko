import type { Locator } from '@playwright/test'
import { test, expect, type TaikoPage } from './fixtures'
import { songToLink } from '../components/song/shareLink'

// Three to four minutes: 100 measures, each with its own line in the kuden.
const MEASURES = 100
const longKuden = 'don doko can ran\n'.repeat(MEASURES).trim()
const NOTES_PER_MEASURE = 5

const writeLongSong = async (taiko: TaikoPage) => {
  await taiko.kuden.fill(longKuden)
  await expect(taiko.score.locator('g[data-name="bar"]')).toHaveCount(MEASURES)
}

const placeCursor = (taiko: TaikoPage, position: number) =>
  taiko.kuden.evaluate((field: HTMLTextAreaElement, position) => {
    field.focus()
    field.setSelectionRange(position, position)
  }, position)

const tapNote = async (taiko: TaikoPage, note: Locator, isMobile: boolean) => {
  await note.scrollIntoViewIfNeeded()
  const { x, y } = (await note.locator('.abcjs-notehead').boundingBox())!
  if (isMobile) await taiko.page.touchscreen.tap(x + 1, y + 1)
  else await taiko.page.mouse.click(x + 1, y + 1)
}

const selectedText = (taiko: TaikoPage) =>
  taiko.kuden.evaluate((field: HTMLTextAreaElement) => ({
    from: field.selectionStart,
    text: field.value.slice(field.selectionStart, field.selectionEnd),
  }))

test('keeps the text and the note being written on screen, at the end of a long song', async ({ taiko, page }) => {
  await writeLongSong(taiko)
  await placeCursor(taiko, longKuden.length)
  await taiko.kuden.pressSequentially(' kon')

  const note = taiko.score.locator('g[data-name="note"]').nth(MEASURES * NOTES_PER_MEASURE)
  await expect(note).toHaveClass(/current-note/)
  await expect(note).toBeInViewport({ ratio: 0.99 })
  await expect(taiko.kuden).toBeInViewport({ ratio: 0.99 })
  // The text does not cover the note.
  const field = (await taiko.kuden.boundingBox())!
  expect((await note.boundingBox())!.y).toBeGreaterThan(field.y + field.height)
  expect(field.height).toBeLessThan(page.viewportSize()!.height / 2)
})

test('marks the note at the cursor only while writing', async ({ taiko, page }) => {
  await writeLongSong(taiko)
  const line = 'don doko can ran\n'.length
  await placeCursor(taiko, line * 50 + 'don'.length)

  const notes = taiko.score.locator('g[data-name="note"]')
  await expect(notes.nth(50 * NOTES_PER_MEASURE)).toHaveClass(/current-note/)
  await expect(notes.nth(50 * NOTES_PER_MEASURE)).toBeInViewport({ ratio: 0.99 })
  await expect(taiko.score.locator('.current-note')).toHaveCount(1)
  await expect(notes.nth(50 * NOTES_PER_MEASURE).locator('.abcjs-notehead')).toHaveCSS('fill', 'rgb(85, 108, 214)')

  await taiko.title.focus()
  await expect(taiko.score.locator('.current-note')).toHaveCount(0)
  await page.evaluate(() => window.scrollTo(0, 600))
  await expect(taiko.kuden).not.toBeInViewport()
})

test('a tap on a note finds it in the text', async ({ taiko, isMobile }) => {
  await writeLongSong(taiko)
  // The can of measure 71.
  const index = 70 * NOTES_PER_MEASURE + 3
  await tapNote(taiko, taiko.score.locator('g[data-name="note"]').nth(index), isMobile)

  const from = 'don doko can ran\n'.length * 70 + 'don doko '.length
  await expect.poll(() => selectedText(taiko)).toEqual({ from, text: 'can' })
  // The field has scrolled to the selected line.
  const { top, shown, line } = await taiko.kuden.evaluate((field: HTMLTextAreaElement) => ({
    top: field.scrollTop,
    shown: field.clientHeight,
    line: field.scrollHeight / field.value.split('\n').length,
  }))
  expect(70 * line).toBeGreaterThanOrEqual(top)
  expect(71 * line).toBeLessThanOrEqual(top + shown)

  await taiko.page.keyboard.type('ran')
  await expect(taiko.score.locator('g[data-name="note"]').nth(index)).toHaveClass(/current-note/)
  await expect(taiko.kuden).toHaveValue(new RegExp(`^.{${from}}ran ran`, 's'))
})

test('marks both halves of a note split by a bar line', async ({ taiko }) => {
  await taiko.kuden.fill('don don don do don kon')
  await taiko.expectScore('c c c c c | c A')
  await placeCursor(taiko, 'don don don do don'.length)
  await expect(taiko.score.locator('.current-note')).toHaveCount(2)
})

test('writes the tempo on the score, and keeps it', async ({ taiko, page, baseURL }) => {
  const drawn = taiko.score.locator('[data-name="tempo"]').first()
  await taiko.kuden.fill('don kon')
  await taiko.expectScore('c A')
  await expect(drawn).toHaveCount(0)

  await taiko.tempo.pressSequentially('1a20')
  await expect(taiko.tempo).toHaveValue('120')
  await expect(taiko.score).toContainText('120')
  await expect(drawn).toBeVisible()
  await taiko.reload()
  await expect(taiko.tempo).toHaveValue('120')

  await page.goto(songToLink({ title: 'Matsuri', kuden: 'don', tempo: 96 }, baseURL!)!)
  await expect(taiko.score).toContainText('96')
  await page.getByRole('button', { name: 'Edit a copy' }).click()
  await expect(taiko.tempo).toHaveValue('96')

  await taiko.tempo.clear()
  await expect(taiko.score).not.toContainText('96')
  await expect(drawn).toHaveCount(0)
})
