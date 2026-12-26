import { test, expect } from './fixtures'

test('draws the score while the kuden is typed', async ({ taiko }) => {
  await taiko.kuden.pressSequentially('don kon')
  await taiko.expectScore('c A')

  await taiko.kuden.pressSequentially(' can ran')
  await taiko.expectScore('c A xc xA |')

  await expect(taiko.kuden).toHaveValue('don kon can ran')
  await expect(taiko.score).toBeVisible()
  await expect(taiko.page.locator('#warnings')).toHaveText('No errors')
})

test('draws eighths, sixteenths and rests', async ({ taiko }) => {
  await taiko.kuden.fill('do ko su ca d k d k m')
  await taiko.expectScore('c A z xc c A c A z |')
})

test('draws every length, from donnn to d/4', async ({ taiko }) => {
  await taiko.kuden.fill('Donnn Konn Can Ra D K/2 C/4 R/4 Do')
  await taiko.expectScore('c | A xc xA c A xc xA | c')
  await expect(taiko.page.locator('#warnings')).toHaveText('No errors')
})

test('draws half and whole rim hits apart from quarter ones', async ({ taiko }) => {
  await taiko.kuden.fill('cannn cann can can rannn rann ran ran')
  await taiko.expectScore('<>c | <>c xc xc | <>A | <>A xA xA |')

  // Half and whole notes share the head, so only the half one has a stem.
  const stems = await taiko.score
    .locator('[data-name="note"]')
    .evaluateAll((notes) => notes.map((note) => note.querySelector('.abcjs-stem') !== null))
  expect(stems).toEqual([false, true, true, true, false, true, true, true])
})

test('keeps the bar line when a note crosses the measure', async ({ taiko }) => {
  // The fourth note is split in two, one half on each side of the bar line.
  await taiko.kuden.fill('don don don do don kon')
  await taiko.expectScore('c c c c c | c A')
})

test('starts a new staff after four measures, or two on phones', async ({ taiko, isMobile }) => {
  const perLine = isMobile ? 2 : 4
  const staffs = taiko.score.locator('.abcjs-top-line')

  await taiko.kuden.fill('don kon don kon '.repeat(perLine))
  await taiko.expectScore(Array(perLine).fill('c A c A |').join(' '))
  await expect(staffs).toHaveCount(1)

  await taiko.kuden.fill('don kon don kon '.repeat(perLine + 1))
  await taiko.expectScore(Array(perLine + 1).fill('c A c A |').join(' '))
  await expect(staffs).toHaveCount(2)
})

test('replaces the score when the kuden changes and empties it when cleared', async ({ taiko }) => {
  await taiko.kuden.fill('don don don')
  await taiko.expectScore('c c c')

  await taiko.kuden.fill('kon')
  await taiko.expectScore('A')

  await taiko.kuden.clear()
  await taiko.expectScore('')
  await expect(taiko.score).toHaveCount(1)
})

test('ignores text that is not kuden', async ({ taiko }) => {
  await taiko.kuden.fill('hey <b>!</b> % 123\ndon')
  await taiko.expectScore('c')
})

test('shows the title above the notes', async ({ taiko }) => {
  const drawnTitle = taiko.score.locator('[data-name="title"]')

  await taiko.kuden.fill('don')
  await taiko.title.pressSequentially('Matsuri 祭り')
  await expect(drawnTitle).toHaveText('Matsuri 祭り')
  await expect(drawnTitle).toBeVisible()
  await taiko.expectScore('c')

  const titleBox = (await drawnTitle.boundingBox())!
  const noteBox = (await taiko.score.locator('[data-name="note"]').boundingBox())!
  expect(titleBox.y + titleBox.height).toBeLessThanOrEqual(noteBox.y)

  await taiko.title.clear()
  await expect(drawnTitle).toHaveCount(0)
})

test('numbers the first measure of each line but the first', async ({ taiko, isMobile }) => {
  await taiko.kuden.fill('don kon don kon '.repeat(9))
  await taiko.expectScore(Array(9).fill('c A c A |').join(' '))
  const numbers = taiko.score.locator('[data-name="bar-number"], [data-name="barNumber"], .abcjs-bar-number')
  await expect(numbers).toHaveText(isMobile ? ['3', '5', '7', '9'] : ['5', '9'])
})

test('draws notes large enough to read, and follows the phone when it turns', async ({ taiko, page, isMobile }) => {
  await taiko.kuden.fill('d k d k d k d k d k d k d k d k '.repeat(4))
  await expect(taiko.score.locator('g[data-name="bar"]')).toHaveCount(4)
  const head = taiko.score.locator('.abcjs-notehead').first()
  const staffs = taiko.score.locator('.abcjs-top-line')
  expect((await head.boundingBox())!.height).toBeGreaterThan(isMobile ? 6 : 7)

  if (!isMobile) return
  await expect(staffs).toHaveCount(2)
  await page.setViewportSize({ width: 740, height: 340 })
  await expect(staffs).toHaveCount(1)
})
