import type { Page } from '@playwright/test'
import { test, expect } from './fixtures'
import { songToLink } from '../components/song/shareLink'
import { LANGUAGES, messagesIn, type Language } from '../components/i18n/language'

const chooseLanguage = async (page: Page, from: Language, to: Language) => {
  await page.getByRole('button', { name: messagesIn(from).settings }).click()
  await page.getByRole('menuitemradio', { name: LANGUAGES.find(({ language }) => language === to)!.name }).click()
  await expect(page.getByRole('menu')).toBeHidden()
}

const expectLanguage = async (page: Page, language: Language) => {
  const t = messagesIn(language)
  await expect(page.locator('html')).toHaveAttribute('lang', language)
  await expect(page.getByRole('textbox', { name: t.musicTitle })).toBeVisible()
  await expect(page.getByRole('button', { name: t.songs, exact: true })).toBeVisible()
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

for (const [locale, language] of [
  ['ja-JP', 'ja'],
  ['pt-BR', 'pt-BR'],
  ['pt-PT', 'pt-BR'],
  ['en-GB', 'en'],
  ['fr-FR', 'en'],
] as const) {
  test.describe(`on a device in ${locale}`, () => {
    test.use({ locale })
    test(`opens in ${language}`, async ({ page }) => {
      await page.goto('/')
      await expectLanguage(page, language)
    })
  })
}

test.describe('on a device in Japanese', () => {
  test.use({ locale: 'ja-JP' })

  test('opens in English for a person who chose English', async ({ page }) => {
    await page.goto('/')
    await expectLanguage(page, 'ja')
    await chooseLanguage(page, 'ja', 'en')
    await expectLanguage(page, 'en')

    await page.reload()
    await expectLanguage(page, 'en')
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('menuitemradio', { name: 'English' })).toBeChecked()
    await expect(page.getByRole('menuitemradio', { name: '日本語' })).not.toBeChecked()
  })

  test('never shows the page in English on the way', async ({ page }) => {
    // What the server sends is in English, so it stays hidden until translated.
    await page.addInitScript(() => {
      const seen: string[] = ((window as any).seen = [])
      const look = () => {
        const button = document.querySelector('header a[href="/play"]')
        if (button && getComputedStyle(button).visibility === 'visible') seen.push(button.textContent!)
        requestAnimationFrame(look)
      }
      look()
    })
    await page.goto('/')
    await expectLanguage(page, 'ja')
    await expect.poll(() => page.evaluate(() => (window as any).seen.length)).toBeGreaterThan(0)
    expect(await page.evaluate(() => [...new Set((window as any).seen)])).toEqual(['演奏'])
  })

  test('opens a link in the language of the reader, with the song as it was written', async ({ page, baseURL }) => {
    const kuden = '[Parte A]\ndon kon'
    await page.goto(songToLink({ title: 'Música', kuden }, baseURL!)!)
    await expect(page.getByRole('heading', { name: '共有された楽譜' })).toBeVisible()
    await expect(page.getByTestId('shared-kuden')).toHaveText(kuden, { useInnerText: true })
    await expect(page.locator('#paper [data-name="title"]')).toHaveText('Música')
    await expect(page.locator('#paper [data-name="part"]')).toHaveText('Parte A')
    await page.goto('about:blank')
    await page.goto('/share')
    await expect(page.getByRole('heading', { name: 'リンクが途中で切れています' })).toBeVisible()
  })
})

test('changing the language keeps the song that is being written', async ({ taiko, page }) => {
  await taiko.title.fill('Matsuri')
  await taiko.kuden.fill('don kon')
  await taiko.expectScore('c A')
  await chooseLanguage(page, 'en', 'pt-BR')
  await expectLanguage(page, 'pt-BR')
  await expect(page.getByRole('textbox', { name: 'Título' })).toHaveValue('Matsuri')
  await expect(page.getByLabel('Kuden')).toHaveValue('don kon')
  await expect(page.getByRole('img', { name: 'Partitura', exact: true })).toBeVisible()
  await expect(page.locator('#warnings')).toHaveText('Nenhum erro')
})

test('changes the language of the other open tabs', async ({ taiko, page, context }) => {
  await expect(taiko.kuden).toBeVisible()
  const other = await context.newPage()
  await other.goto('/')
  await expectLanguage(other, 'en')
  await chooseLanguage(page, 'en', 'ja')
  await expectLanguage(other, 'ja')
})

for (const { language } of LANGUAGES) {
  const t = messagesIn(language)

  test.describe(`the layout in ${language}`, () => {
    test.use({ locale: language })

    test('fits every page on the screen', async ({ page, isMobile }) => {
      await page.goto('/')
      await page.locator('#kuden-input').fill('don don don don kon\n[A section with quite a long name]\ndon')
      for (const width of isMobile ? [320, 375, 393] : [900, 1280]) {
        await page.setViewportSize({ width, height: 700 })
        for (const path of ['/', '/play', '/share']) {
          await page.goto(path)
          await expect(page.locator('html')).toHaveAttribute('lang', language)
          expect(await overflow(page), `${path} at ${width}px`).toBe(0)
          if (path === '/play') {
            // With every control that a song adds.
            await page.getByRole('slider', { name: t.tempo }).fill('75')
            await page.getByLabel(t.passage).selectOption('0')
            await expect(page.getByLabel(t.toMeasure)).toBeVisible()
            expect(await overflow(page), `${path} at ${width}px, with a section`).toBe(0)
            await page.getByLabel(t.passage).selectOption('1')
            expect(await overflow(page), `${path} at ${width}px, with a long name`).toBe(0)
            const record = (await page.getByRole('button', { name: t.record, exact: true }).boundingBox())!
            const beats = (await page.getByTestId('beat').boundingBox())!
            expect(beats.y, 'the beats stay beside the buttons').toBeLessThan(record.y + record.height)
          }

          // The top bar stays in one line, with every word whole.
          const buttons = page.getByRole('banner').locator('button:visible, a:visible')
          await expect(page.getByRole('button', { name: t.settings })).toBeInViewport({ ratio: 1 })
          const heights = await buttons.evaluateAll((all) => all.map((each) => each.getBoundingClientRect().height))
          expect(Math.max(...heights), `top bar of ${path} at ${width}px`).toBeLessThan(45)
          expect((await page.getByText('abc taiko', { exact: true }).boundingBox())!.height).toBeLessThan(40)
        }
      }
    })

    test('keeps the title and its buttons in one line', async ({ page, isMobile }) => {
      if (isMobile) await page.setViewportSize({ width: 375, height: 700 })
      await page.goto('/')
      const title = (await page.getByRole('textbox', { name: t.musicTitle }).boundingBox())!
      for (const name of [t.songs, t.share]) {
        const button = (await page.getByRole('button', { name, exact: true }).boundingBox())!
        expect(button.y, name).toBeLessThan(title.y + title.height)
      }
    })

    test('plays, saves and lists songs', async ({ page }) => {
      await page.goto('/play')
      await page.getByRole('slider', { name: t.tempo }).fill('180')
      await page.getByRole('button', { name: t.record, exact: true }).click()
      await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('[data-beat]')?.dataset.beat || -9) >= 0)
      await page.keyboard.press('j')
      await expect(page.getByRole('status')).toHaveText(t.recording(1))
      await page.getByRole('button', { name: t.stop, exact: true }).click()
      await expect(page.getByTestId('take-kuden')).toHaveText('don m m m')
      await page.getByRole('link', { name: t.backToEditor }).click()

      await expect(page.getByText(t.onlyInThisBrowser(1))).toBeVisible()
      await page.getByRole('button', { name: t.exampleSong, exact: true }).click()
      await expect(page.locator('#paper [data-name="part"]')).toHaveText(Object.values(t.exampleSections))
      await page.getByRole('button', { name: t.backToMySong }).click()
      await expect(page.locator('#kuden-input')).toHaveValue('don m m m')
      await page.getByRole('button', { name: t.songs, exact: true }).click()
      const dialog = page.getByRole('dialog', { name: t.yourSongs })
      await expect(dialog.getByRole('listitem').filter({ hasText: t.untitled })).toHaveCount(1)
      expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
      await page.getByLabel(t.backupFile).setInputFiles({
        name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from('x'),
      })
      await expect(dialog.getByText(t.backupBroken)).toBeVisible()
    })
  })
}
