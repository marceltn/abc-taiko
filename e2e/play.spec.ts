import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'

type Stroke = 'don' | 'kon' | 'can' | 'ran'

const keys: Record<Stroke, string> = { ran: 'd', kon: 'f', don: 'j', can: 'k' }
// From the centre of the drum, as a part of its radius.
const places: Record<Stroke, number> = { ran: -0.85, kon: -0.3, don: 0.3, can: 0.85 }

const waitForBeat = (page: Page, beat: number) =>
  page.waitForFunction(
    (wanted) => Number(document.querySelector<HTMLElement>('[data-beat]')?.dataset.beat || -9) >= wanted,
    beat,
    { polling: 10 }
  )

const setTempo = async (page: Page, bpm: number) => {
  const slider = page.getByRole('slider')
  await slider.fill(String(bpm))
  await expect(page.getByText(`${bpm} bpm`)).toBeVisible()
}

const hitDrum = async (page: Page, stroke: Stroke, isMobile: boolean) => {
  const box = (await page.getByTestId('taiko').getByRole('img').boundingBox())!
  const x = box.x + (box.width / 2) * (1 + places[stroke])
  const y = box.y + box.height / 2
  await (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
}

// Plays one stroke on each beat and stops.
const recordTake = async (page: Page, strokes: Stroke[], hit: (stroke: Stroke) => Promise<void>) => {
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  for (let i = 0; i < strokes.length; i++) {
    await waitForBeat(page, i)
    await hit(strokes[i])
  }
  await page.getByRole('button', { name: 'Stop' }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/play')
  await setTempo(page, 60)
})

test('writes the strokes played on the drum', async ({ page, isMobile }) => {
  await recordTake(page, ['don', 'kon', 'can', 'ran', 'don'], (stroke) => hitDrum(page, stroke, isMobile))
  await expect(page.getByTestId('take-kuden')).toHaveText('don kon can ran  don m m m')
  await expect(page.getByRole('img', { name: 'Sheet Music' })).toBeVisible()
  await expect(page.locator('#warnings')).toHaveText('No errors')
})

test('writes the strokes played on the keyboard, and undoes and redoes takes', async ({ page }) => {
  const press = (stroke: Stroke) => page.keyboard.press(keys[stroke])
  const kuden = page.getByTestId('take-kuden')

  await recordTake(page, ['ran', 'kon', 'don', 'can'], press)
  await expect(kuden).toHaveText('ran kon don can')

  await recordTake(page, ['don', 'don'], press)
  await expect(kuden).toHaveText('don don m m')

  await page.getByRole('button', { name: 'Undo take' }).click()
  await expect(kuden).toHaveText('ran kon don can')
  await page.getByRole('button', { name: 'Undo take' }).click()
  await expect(kuden).toHaveCount(0)
  await page.getByRole('button', { name: 'Redo take' }).click()
  await expect(kuden).toHaveText('ran kon don can')
})

test('writes an eighth between two beats', async ({ page }) => {
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await waitForBeat(page, 0)
  await page.keyboard.press('j')
  await page.waitForTimeout(500)
  await page.keyboard.press('f')
  await waitForBeat(page, 1)
  await page.keyboard.press('j')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByTestId('take-kuden')).toHaveText('do ko don m m')
})

test('makes no take without hits', async ({ page }) => {
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('status')).toContainText('No hits')
  await expect(page.getByTestId('take-kuden')).toHaveCount(0)
})

test('puts the take in an empty editor', async ({ page, taiko }) => {
  await page.getByRole('link', { name: 'Play', exact: true }).click()
  await setTempo(page, 60)
  await recordTake(page, ['don', 'can'], (stroke) => page.keyboard.press(keys[stroke]))
  await page.getByRole('button', { name: 'Use in the editor' }).click()
  await expect(taiko.kuden).toHaveValue('don can m m')
  await expect(page.getByLabel('Tempo')).toHaveValue('60')
  await taiko.expectScore('c xc z z |')
})

test('asks before touching a kuden already written', async ({ page, taiko }) => {
  await taiko.kuden.fill('kon kon')
  await taiko.expectScore('A A')
  await page.goto('/play')
  await setTempo(page, 60)
  await recordTake(page, ['don'], () => page.keyboard.press('j'))

  const use = page.getByRole('button', { name: 'Use in the editor' })
  const dialog = page.getByRole('dialog', { name: 'The editor is not empty' })
  await use.click()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await page.getByRole('link', { name: 'Back to the editor' }).click()
  await expect(taiko.kuden).toHaveValue('kon kon')

  await page.goto('/play')
  await setTempo(page, 60)
  await recordTake(page, ['don'], () => page.keyboard.press('j'))
  await use.click()
  await dialog.getByRole('button', { name: 'Add to the end' }).click()
  await expect(taiko.kuden).toHaveValue('kon kon m m\ndon m m m')
})

test('makes the take a new song and keeps the open one', async ({ page, taiko }) => {
  await taiko.title.fill('Matsuri')
  await taiko.kuden.fill('kon kon')
  await taiko.expectScore('A A')
  await page.goto('/play')
  await setTempo(page, 60)
  await recordTake(page, ['don'], () => page.keyboard.press('j'))

  await page.getByRole('button', { name: 'Use in the editor' }).click()
  await page.getByRole('button', { name: 'New song' }).click()
  await expect(taiko.kuden).toHaveValue('don m m m')
  await expect(taiko.title).toHaveValue('')

  await page.getByRole('button', { name: 'Songs' }).click()
  await page.getByRole('dialog').getByText('Matsuri').click()
  await expect(taiko.kuden).toHaveValue('kon kon')
})

test('fits the whole drum on the screen and keeps it still while recording', async ({ page }) => {
  const start = page.getByRole('button', { name: 'Start', exact: true })
  const drum = page.getByTestId('taiko').getByRole('img')
  await expect(start).toBeInViewport({ ratio: 1 })
  await expect(drum).toBeInViewport({ ratio: 0.99 })

  const before = await drum.boundingBox()
  await start.click()
  await waitForBeat(page, 0)
  expect(await drum.boundingBox()).toEqual(before)
  await page.keyboard.press('j')
  await expect(page.getByRole('status')).toHaveText('Recording, 1 hit')
  expect(await drum.boundingBox()).toEqual(before)
})

test('shows the keys on the drum, but no stroke names', async ({ page, isMobile }) => {
  const drum = page.getByTestId('taiko').getByRole('img')
  await expect(drum).toBeVisible()
  const visible = await drum.locator('text').evaluateAll((texts) =>
    texts.filter((text) => text.getBoundingClientRect().width > 0).map((text) => text.textContent)
  )
  expect(visible).toEqual(isMobile ? [] : ['key D', 'key F', 'key J', 'key K'])
  // Screen readers still hear which stroke is where.
  await expect(drum).toHaveAccessibleName(/Kon.*Don.*Ran.*Can/)
})

test('explains the note speed and changes it after a take, without playing again', async ({ page }) => {
  await expect(page.getByText('up to 2 hits per click')).toBeInViewport({ ratio: 1 })

  await page.getByRole('button', { name: 'Start', exact: true }).click()
  await waitForBeat(page, 0)
  await page.keyboard.press('j')
  await page.waitForTimeout(250)
  await page.keyboard.press('f')
  await waitForBeat(page, 1)
  await page.keyboard.press('j')
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByText('No need to play again')).toBeVisible()

  await page.getByRole('button', { name: 'Fast notes' }).click()
  await expect(page.getByText('3 or 4 hits per click')).toBeInViewport({ ratio: 1 })
  await expect(page.getByTestId('take-kuden')).toHaveText('d ko. don m m')
})

for (const locale of ['en-US', 'pt-BR', 'ja-JP']) {
  test.describe(`in ${locale}`, () => {
    test.use({ locale })
    test('fits the note speeds and the drum on the screen', async ({ page, isMobile }) => {
      const options = page.locator('[aria-describedby="note-speed-hint"]').getByRole('button')
      const drum = page.getByTestId('taiko').getByRole('img')
      await expect(options).toHaveCount(2)
      const before = await drum.boundingBox()
      for (const option of await options.all()) {
        await option.click()
        await expect(option).toBeInViewport({ ratio: 1 })
        await expect(page.locator('#note-speed-hint')).toBeInViewport({ ratio: 1 })
        await expect(drum).toBeInViewport({ ratio: 0.99 })
        expect(await drum.boundingBox()).toEqual(before)
      }

      if (!isMobile) return
      await page.setViewportSize({ width: 734, height: 343 })
      for (const option of await options.all()) {
        await option.click()
        await expect(drum).toBeInViewport({ ratio: 0.99 })
      }
    })
  })
}

test('fits the whole drum on a phone on its side', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'only phones turn')
  await page.setViewportSize({ width: 734, height: 343 })
  await expect(page.getByRole('button', { name: 'Start', exact: true })).toBeInViewport({ ratio: 1 })
  await expect(page.getByTestId('taiko').getByRole('img')).toBeInViewport({ ratio: 0.99 })
})

test('gives each of two thumbs its own hit, without zoom or scroll', async ({ page }) => {
  const outcome = await page.getByTestId('taiko').evaluate((stage) => {
    const box = stage.querySelector('svg')!.getBoundingClientRect()
    const hit: string[] = []
    // Seen from outside through the flash of each part of the drum.
    for (const zone of stage.querySelectorAll<SVGPathElement>('path[data-stroke]')) {
      zone.animate = () => {
        hit.push(zone.dataset.stroke!)
        return null as unknown as Animation
      }
    }
    ;[-0.3, 0.3].forEach((place, i) =>
      stage.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId: i + 1,
          pointerType: 'touch',
          isPrimary: i === 0,
          clientX: box.x + (box.width / 2) * (1 + place),
          clientY: box.y + box.height / 2,
        })
      )
    )
    const touch = new Event('touchstart', { cancelable: true, bubbles: true })
    stage.dispatchEvent(touch)
    return { hit, touchAction: getComputedStyle(stage).touchAction, cancelled: touch.defaultPrevented }
  })
  expect(outcome).toEqual({ hit: ['kon', 'don'], touchAction: 'none', cancelled: true })
})
