import type { Page } from '@playwright/test'
import { test, expect, TaikoPage } from './fixtures'
import { songToLink } from '../components/song/shareLink'

const song = { title: 'Matsuri 祭り', kuden: 'don doko\ncan ran cann su. do\nd k d k don' }

// Stands in for the share sheet, which a test cannot see. It fails with the
// given error, or keeps what was shared.
const fakeShareSheet = (page: Page, error?: string) =>
  page.addInitScript((name) => {
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async (data: ShareData) => {
        ;(window as any).shared = data
        if (name) throw new DOMException('', name)
      },
    })
  }, error)

const fakeClipboard = (page: Page, works: boolean) =>
  page.addInitScript((works) => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined })
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async (text: string) => {
          if (!works) throw new DOMException('', 'NotAllowedError')
          ;(window as any).copied = text
        },
      },
    })
  }, works)

const shareButton = (page: Page) => page.getByRole('button', { name: 'Share', exact: true })

// The drawing itself, without the ids that abcjs numbers as it goes.
const drawing = (taiko: TaikoPage) =>
  taiko.score.locator('path').evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))

const openLink = async (page: Page, baseURL: string, shared = song) => {
  await page.goto(songToLink(shared, baseURL)!)
  await expect(page.getByRole('heading', { name: 'Shared score' })).toBeVisible()
  return new TaikoPage(page)
}

const savedKuden = (page: Page) =>
  page.evaluate(() => window.localStorage.getItem('@abc-taiko/kuden'))

test('whoever opens the link sees the same score as the sender', async ({ page, taiko, browser, baseURL }) => {
  await fakeShareSheet(page)
  await taiko.reload()
  await taiko.title.fill(song.title)
  await taiko.kuden.fill(song.kuden)
  const symbols = 'c c A xc xA | <>c z c c A c | A c'
  await taiko.expectScore(symbols)
  await shareButton(page).click()
  const shared = await page.evaluate(() => (window as any).shared)
  expect(shared.title).toBe(song.title)
  const sent = await drawing(taiko)

  // Another person: nothing in common with the sender but the link.
  const context = await browser.newContext({ baseURL })
  const receiver = new TaikoPage(await context.newPage())
  const requests: string[] = []
  receiver.page.on('request', (request) => requests.push(request.url()))
  await receiver.page.goto(shared.url)
  await receiver.expectScore(symbols)
  expect(await drawing(receiver)).toEqual(sent)
  await expect(receiver.score.locator('[data-name="title"]')).toHaveText(song.title)
  await expect(receiver.page.getByTestId('shared-kuden')).toHaveText(song.kuden, { useInnerText: true })
  await expect(receiver.page).toHaveTitle(/^Matsuri 祭り/)
  await expect(receiver.page.locator('#warnings')).toHaveText('No errors')

  // The song never leaves the browser.
  const secret = new URL(shared.url).hash.slice(1, 20)
  expect(requests.filter((url) => url.split('#')[0].includes(secret))).toEqual([])
  await context.close()
})

test('shares only when there is a score', async ({ page, taiko }) => {
  await expect(shareButton(page)).toBeDisabled()
  await taiko.kuden.fill('don')
  await expect(shareButton(page)).toBeEnabled()
})

test('copies the link where there is no share sheet', async ({ page, taiko, baseURL }) => {
  await fakeClipboard(page, true)
  await taiko.reload()
  await taiko.kuden.fill('don kon')
  await shareButton(page).click()
  await expect(page.getByText('Link copied')).toBeVisible()
  expect(await page.evaluate(() => (window as any).copied)).toBe(
    songToLink({ title: '', kuden: 'don kon' }, baseURL!)
  )
})

test('shows the link when it cannot be copied', async ({ page, taiko, baseURL }) => {
  await fakeClipboard(page, false)
  await taiko.reload()
  await taiko.kuden.fill('don kon')
  await shareButton(page).click()
  await expect(page.getByRole('dialog', { name: 'Share this score' }).getByLabel('Link')).toHaveValue(
    songToLink({ title: '', kuden: 'don kon' }, baseURL!)!
  )
})

test('does nothing more when the share sheet is closed', async ({ page, taiko }) => {
  await fakeShareSheet(page, 'AbortError')
  await taiko.reload()
  await taiko.kuden.fill('don')
  await shareButton(page).click()
  await expect.poll(() => page.evaluate(() => !!(window as any).shared)).toBe(true)
  await expect(page.getByText('Link copied')).toBeHidden()
  await expect(page.getByRole('dialog')).toBeHidden()
})

test('says when a score is too long for a link', async ({ page, taiko }) => {
  await taiko.title.fill('a'.repeat(301))
  await taiko.kuden.fill('don')
  await shareButton(page).click()
  await expect(page.getByText('This score is too long to fit in a link')).toBeVisible()
})

test('opening a link leaves the saved score alone', async ({ page, taiko, baseURL }) => {
  await taiko.kuden.fill('kon kon')
  await openLink(page, baseURL!)
  expect(await savedKuden(page)).toBe('kon kon')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Shared score' })).toBeVisible()
  await taiko.open()
  await expect(taiko.kuden).toHaveValue('kon kon')
})

test('asks before a copy replaces the saved score', async ({ page, taiko, baseURL }) => {
  await taiko.kuden.fill('kon kon')
  await openLink(page, baseURL!)

  await page.getByRole('button', { name: 'Edit a copy' }).click()
  const question = page.getByRole('dialog', { name: 'Replace your score?' })
  await question.getByRole('button', { name: 'Cancel' }).click()
  await expect(question).toBeHidden()
  expect(await savedKuden(page)).toBe('kon kon')

  await page.getByRole('button', { name: 'Edit a copy' }).click()
  await question.getByRole('button', { name: 'Open mine' }).click()
  await expect(taiko.kuden).toHaveValue('kon kon')

  await openLink(page, baseURL!)
  await page.getByRole('button', { name: 'Edit a copy' }).click()
  await question.getByRole('button', { name: 'Replace mine' }).click()
  await expect(taiko.kuden).toHaveValue(song.kuden)
  await expect(taiko.title).toHaveValue(song.title)
  await taiko.reload()
  await expect(taiko.kuden).toHaveValue(song.kuden)
})

test('edits a copy at once when nothing is saved', async ({ page, baseURL }) => {
  const taiko = await openLink(page, baseURL!)
  await page.getByRole('button', { name: 'Edit a copy' }).click()
  await expect(taiko.kuden).toHaveValue(song.kuden)
  await taiko.kuden.fill('don kon')
  await taiko.expectScore('c A')
})

test('explains a cut link instead of a blank page', async ({ page, baseURL }) => {
  const link = songToLink(song, baseURL!)!
  for (const broken of [link.slice(0, -12), link.split('#')[0]]) {
    await page.goto('about:blank')
    await page.goto(broken)
    await expect(page.getByRole('heading', { name: 'This link is incomplete' })).toBeVisible()
  }
  // Pasting the whole link over the cut one changes only the hash.
  await page.goto(link)
  await expect(page.getByRole('heading', { name: 'Shared score' })).toBeVisible()

  await page.goto(link.slice(0, -12))
  await page.getByRole('link', { name: 'Write a score' }).click()
  await expect(page.getByLabel('Kuden')).toBeVisible()
})

test('shows code in a shared song as plain text', async ({ page, baseURL }) => {
  const code = '<img src=x onerror="window.hacked=1"><script>window.hacked=1</script>'
  const taiko = await openLink(page, baseURL!, { title: `${code}\nK: C\n%%${code}`, kuden: `don ${code}` })
  await expect(page.getByTestId('shared-kuden')).toHaveText(`don ${code}`)
  await expect(taiko.score.locator('[data-name="title"]')).toContainText('<img src=x')
  await expect(page.locator('img[src="x"]')).toHaveCount(0)
  expect(await page.evaluate(() => (window as any).hacked)).toBeUndefined()
})

test('opens a song of 300 measures, and fits the screen', async ({ page, baseURL }) => {
  const taiko = await openLink(page, baseURL!, { title: 'Long', kuden: 'don doko can d k d k\n'.repeat(300) })
  await expect(taiko.score.locator('g[data-name="bar"]')).toHaveCount(300, { timeout: 15_000 })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  )
  expect(overflow, 'sideways scroll').toBe(0)
})
