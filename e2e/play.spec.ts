import type { Page } from '@playwright/test'
import { test, expect, type TaikoPage } from './fixtures'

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
  await expect(page.getByText(`${bpm} bpm`, { exact: true })).toBeVisible()
}

const hitDrum = async (page: Page, stroke: Stroke, isMobile: boolean) => {
  const box = (await page.getByTestId('taiko').getByRole('img').boundingBox())!
  const x = box.x + (box.width / 2) * (1 + places[stroke])
  const y = box.y + box.height / 2
  await (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
}

// Plays one stroke on each beat and stops.
const recordTake = async (page: Page, strokes: Stroke[], hit: (stroke: Stroke) => Promise<void>) => {
  await page.getByRole('button', { name: 'Record', exact: true }).click()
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

test('undoes and redoes takes', async ({ page }) => {
  const press = (stroke: Stroke) => page.keyboard.press(keys[stroke])
  const kuden = page.getByTestId('take-kuden')

  await recordTake(page, ['ran', 'kon', 'don', 'can'], press)
  await expect(kuden).toHaveText('ran kon don can')

  // The same measure again, which is chosen after a take.
  await recordTake(page, ['don', 'don'], press)
  await expect(kuden).toHaveText('don don m m')

  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(kuden).toHaveText('ran kon don can')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(kuden).toHaveCount(0)
  await page.getByRole('button', { name: 'Redo' }).click()
  await expect(kuden).toHaveText('ran kon don can')
})

test('writes an eighth between two beats', async ({ page }) => {
  await page.getByRole('button', { name: 'Record', exact: true }).click()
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
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await page.getByRole('button', { name: 'Stop' }).click()
  await expect(page.getByRole('status')).toContainText('No hits')
  await expect(page.getByTestId('take-kuden')).toHaveCount(0)
})

test('writes the take in the open song', async ({ page, taiko }) => {
  await page.getByRole('link', { name: 'Play', exact: true }).click()
  await setTempo(page, 60)
  await recordTake(page, ['don', 'can'], (stroke) => page.keyboard.press(keys[stroke]))
  await page.getByRole('link', { name: 'Back to the editor' }).click()
  await expect(taiko.kuden).toHaveValue('don can m m')
  await expect(page.getByLabel('Tempo')).toHaveValue('60')
  await taiko.expectScore('c xc z z |')
})

const openPlay = async (taiko: TaikoPage, kuden: string) => {
  await taiko.kuden.fill(kuden)
  await taiko.page.getByRole('link', { name: 'Play', exact: true }).click()
  await setTempo(taiko.page, 120)
}

const expectKuden = async (taiko: TaikoPage, kuden: string) => {
  await taiko.page.getByRole('link', { name: 'Back to the editor' }).click()
  await expect(taiko.kuden).toHaveValue(kuden)
}

test('adds a take after the end of the song, without touching what is there', async ({ page, taiko }) => {
  await openPlay(taiko, 'kon kon')
  await expect(page.getByTestId('plan')).toContainText('Record adds the Okedo after the end')
  await recordTake(page, ['don'], () => page.keyboard.press('j'))
  await expect(page.getByRole('status')).toHaveText('Recorded in measure 2.')
  await expectKuden(taiko, 'kon kon m m\ndon m m m')
})

test('makes a new song and keeps the open one', async ({ page, taiko }) => {
  await taiko.title.fill('Matsuri')
  await openPlay(taiko, 'kon kon')
  await expect(page.getByRole('heading', { name: 'Matsuri' })).toBeVisible()
  await page.getByRole('button', { name: 'Songs' }).click()
  await page.getByRole('button', { name: 'New song' }).click()
  await expect(page.getByRole('heading', { name: 'Untitled' })).toBeVisible()
  await setTempo(page, 120)
  await recordTake(page, ['don'], () => page.keyboard.press('j'))

  await page.getByRole('button', { name: 'Songs' }).click()
  await page.getByRole('dialog').getByText('Matsuri').click()
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0)
  await expectKuden(taiko, 'kon kon')
})

// What the page gave to the audio system: the pitch at the start of each sound.
const listenToSounds = (page: Page) =>
  page.addInitScript(() => {
    const sounds: number[] = ((window as any).sounds = [])
    const set = AudioParam.prototype.setValueAtTime
    AudioParam.prototype.setValueAtTime = function (value, time) {
      if (value > 60) sounds.push(Math.round(value))
      return set.call(this, value, time)
    }
  })
const soundsOf = (page: Page) => page.evaluate(() => (window as any).sounds as number[])
const OKEDO_DON = 190
const SHIME_DON = 399

test('plays all the taikos of a part, and goes on from a pause', async ({ page, taiko }) => {
  await listenToSounds(page)
  await taiko.kuden.fill('[A]\ncan can can can\n[B]\nokedo: don don don don x4\nshime: don don don don x4')
  await expect(taiko.score).toBeAttached()
  await page.goto('/play')
  await setTempo(page, 120)
  await page.getByLabel('Which part').selectOption('B')
  await expect(page.getByLabel('From measure')).toHaveValue('0')
  await expect(page.getByLabel('From measure').locator('option')).toHaveText(['2', '3', 'After 3'])

  const listen = page.getByRole('button', { name: 'Listen' })
  await listen.click()
  await expect(page.getByRole('status')).toHaveText('Playing, measure 2')
  await expect(page.locator('#paper .current-note').first()).toBeAttached()
  await page.getByRole('button', { name: 'Pause' }).click()
  await expect(page.getByRole('status')).toHaveText('Paused at measure 2')
  await listen.click()
  await expect(page.getByRole('status')).toHaveText('Playing, measure 3')
  await expect(page.getByRole('status')).toHaveText('Four clicks, then play.')
  await expect(listen).toBeEnabled()

  // Each note once, and nothing of the other part.
  expect((await soundsOf(page)).sort()).toEqual([...Array(4).fill(OKEDO_DON), ...Array(4).fill(SHIME_DON)])
})

test('records again only the chosen measures of one taiko, with the others playing', async ({ page, taiko }) => {
  await listenToSounds(page)
  const kuden = (second: string) => `[A]\ndon don don don ${second} kon kon kon kon\nshime: x4 don don don don x4\n\n[B]\ncan`
  await taiko.kuden.fill(kuden('ran ran ran ran'))
  await expect(taiko.score).toBeAttached()
  await page.goto('/play')
  await setTempo(page, 120)
  await page.getByLabel('Which part').selectOption('A')
  await page.getByLabel('From measure').selectOption('2')
  await page.getByLabel('To measure').selectOption('2')
  await expect(page.getByTestId('plan')).toHaveText('Record changes only the Okedo, in measure 2. The others play along.')

  // It stops alone at the end of the measure.
  await page.getByRole('button', { name: 'Record', exact: true }).click()
  await waitForBeat(page, 1)
  await page.keyboard.press('k')
  await expect(page.getByRole('status')).toHaveText('Recorded in measure 2.')
  const sounds = await soundsOf(page)
  expect(sounds.filter((pitch) => pitch === SHIME_DON)).toHaveLength(4)
  expect(sounds).not.toContain(OKEDO_DON)

  await expectKuden(taiko, kuden('m can m m'))
})

test('brings back what a bad take replaced', async ({ page, taiko }) => {
  await openPlay(taiko, 'don kon don kon\nran ran ran ran')
  await page.getByLabel('Which part').selectOption('Choose measures')
  await page.getByLabel('To measure').selectOption('1')
  await recordTake(page, ['can'], () => page.keyboard.press('k'))
  await expect(page.getByTestId('take-kuden')).toHaveText('can m m m')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByLabel('To measure')).toHaveValue('1')
  await expectKuden(taiko, 'don kon don kon\nran ran ran ran')
})

test('builds a song with sections and several taikos without leaving the page', async ({ page, taiko }) => {
  await page.getByRole('link', { name: 'Play', exact: true }).click()
  await setTempo(page, 120)
  const press = (stroke: Stroke) => page.keyboard.press(keys[stroke])
  const dialog = page.getByRole('dialog')
  const name = async (text: string) => {
    await dialog.getByLabel('Name').fill(text)
    await dialog.getByRole('button', { name: 'Add' }).click()
    await expect(dialog).toBeHidden()
  }

  await page.getByLabel('Which part').selectOption('+ New section')
  await name('Intro')
  await recordTake(page, ['don', 'don'], press)

  await page.getByLabel('Which taiko').selectOption('Shime')
  await recordTake(page, ['kon'], press)

  await page.getByLabel('Which taiko').selectOption('Okedo')
  await page.getByLabel('Which taiko').selectOption('+ Another Okedo')
  await name('Ana')
  await recordTake(page, ['can'], press)

  await page.getByRole('button', { name: 'Continue from measure 2' }).click()
  await recordTake(page, ['ran'], press)

  await page.getByLabel('Which part').selectOption('+ New section')
  await name('End')
  await page.getByLabel('Which taiko').selectOption('Okedo')
  await recordTake(page, ['don'], press)

  await expectKuden(
    taiko,
    '[Intro]\ndon don m m\nshime: kon m m m\nokedo Ana: can m m m\nran m m m\n\n[End]\ndon m m m\n'
  )
})

test('keeps the speed of the song until asked to change it', async ({ page, taiko }) => {
  await openPlay(taiko, 'don')
  await page.getByRole('button', { name: 'Use 120 bpm in the song' }).click()
  await page.getByRole('link', { name: 'Back to the editor' }).click()
  await expect(page.getByLabel('Tempo')).toHaveValue('120')
})

test('fits the whole drum on the screen and keeps it still while recording', async ({ page }) => {
  const start = page.getByRole('button', { name: 'Record', exact: true })
  const drum = page.getByTestId('taiko').getByRole('img')
  await expect(start).toBeInViewport({ ratio: 1 })

  await start.click()
  await expect(page.getByRole('status')).toHaveText('Get ready')
  await expect(page.getByRole('button', { name: 'Stop' })).toBeInViewport({ ratio: 1 })
  await expect(drum).toBeInViewport({ ratio: 0.99 })
  // From the top of the page: Safari may round the scroll by a pixel while it
  // settles.
  const place = () =>
    drum.evaluate((element) => {
      const { left, top, width, height } = element.getBoundingClientRect()
      return [left, top + window.scrollY, width, height].map(Math.round)
    })
  const before = await place()
  await waitForBeat(page, 0)
  expect(await place()).toEqual(before)
  await page.keyboard.press('j')
  await expect(page.getByRole('status')).toHaveText('Recording, 1 hit')
  expect(await place()).toEqual(before)
  await expect(drum).toBeInViewport({ ratio: 0.99 })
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

  await page.getByRole('button', { name: 'Record', exact: true }).click()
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

// Where the page goes by itself when a recording starts.
const showControls = (page: Page) =>
  page.locator('#note-speed-hint').evaluate((hint) => hint.parentElement!.scrollIntoView({ block: 'start' }))

for (const locale of ['en-US', 'pt-BR', 'ja-JP']) {
  test.describe(`in ${locale}`, () => {
    test.use({ locale })
    test('fits the note speeds and the drum on the screen', async ({ page, isMobile }) => {
      const options = page.locator('[aria-describedby="note-speed-hint"]').getByRole('button')
      const drum = page.getByTestId('taiko').getByRole('img')
      await expect(options).toHaveCount(2)
      await showControls(page)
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
      await showControls(page)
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
  await showControls(page)
  await expect(page.getByRole('button', { name: 'Record', exact: true })).toBeInViewport({ ratio: 1 })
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
