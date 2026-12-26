import { readFile } from 'node:fs/promises'
import type { Page } from '@playwright/test'
import { test, expect, TaikoPage } from './fixtures'

const openSongs = async (page: Page) => {
  await page.getByRole('button', { name: 'Songs', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Your songs' })
  await expect(dialog).toBeVisible()
  return dialog
}

const items = (page: Page) => page.getByRole('list', { name: 'Songs' }).getByRole('listitem')

const write = async (taiko: TaikoPage, title: string, kuden: string) => {
  await openSongs(taiko.page)
  await taiko.page.getByRole('button', { name: 'New song' }).click()
  await expect(taiko.kuden).toHaveValue('')
  await taiko.title.fill(title)
  await taiko.kuden.fill(kuden)
}

const choose = async (page: Page, song: string, option: string) => {
  await page.getByRole('button', { name: `Options for ${song}`, exact: true }).click()
  await page.getByRole('menuitem', { name: option }).click()
}

const loadFile = (page: Page, text: string) =>
  page.getByLabel('Backup file').setInputFiles({
    name: 'backup.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  })

// Without this, the phones of the tests may open a real share sheet.
const withoutShareSheet = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: undefined })
  })

const downloadBackup = async (page: Page) => {
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save backup' }).last().click()
  const file = await download
  expect(file.suggestedFilename()).toMatch(/^abc-taiko-\d{4}-\d\d-\d\d\.json$/)
  return readFile(await file.path(), 'utf8')
}

test('the song saved before the library existed is there after the update', async ({ page }) => {
  await page.addInitScript(() => {
    if (window.localStorage.length > 0) return
    window.localStorage.setItem('@abc-taiko/music-title', 'Matsuri')
    window.localStorage.setItem('@abc-taiko/kuden', 'don doko')
  })
  const taiko = new TaikoPage(page)
  await taiko.open()
  await expect(taiko.title).toHaveValue('Matsuri')
  await expect(taiko.kuden).toHaveValue('don doko')
  await taiko.expectScore('c c A')

  await taiko.reload()
  await expect(taiko.kuden).toHaveValue('don doko')
  await openSongs(page)
  await expect(items(page)).toHaveCount(1)
  await expect(items(page)).toContainText('Matsuri')
})

test('keeps several songs and opens each one', async ({ page, taiko }) => {
  await write(taiko, 'First', 'don kon')
  await write(taiko, 'Second', 'can ran')
  await taiko.reload()
  await expect(taiko.title).toHaveValue('Second')

  await openSongs(page)
  await expect(items(page)).toHaveCount(2)
  await expect(items(page).first()).toContainText('Second')
  await page.getByRole('button', { name: /^First/ }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(taiko.title).toHaveValue('First')
  await taiko.expectScore('c A')

  // A change goes to the open song only, which is also the one of the next visit.
  await taiko.kuden.fill('don')
  await taiko.reload()
  await expect(taiko.kuden).toHaveValue('don')
  await openSongs(page)
  await page.getByRole('button', { name: /^Second/ }).click()
  await expect(taiko.kuden).toHaveValue('can ran')
})

test('renames and duplicates a song', async ({ page, taiko }) => {
  await write(taiko, 'Matsuri', 'don')
  await openSongs(page)
  await choose(page, 'Matsuri', 'Rename')
  await page.getByLabel('New title').fill('Yatai')
  await page.getByRole('button', { name: 'Rename' }).click()
  await expect(items(page)).toContainText('Yatai')
  await choose(page, 'Yatai', 'Duplicate')
  await expect(items(page)).toHaveCount(2)

  await page.getByRole('button', { name: /^Yatai \(copy\)/ }).click()
  await taiko.kuden.fill('kon')
  await openSongs(page)
  await page.getByRole('button', { name: /^Yatai [^(]/ }).click()
  await expect(taiko.title).toHaveValue('Yatai')
  await expect(taiko.kuden).toHaveValue('don')
})

test('deletes a song, and brings it back with undo', async ({ page, taiko }) => {
  await write(taiko, 'Other', 'kon')
  await write(taiko, 'Matsuri', 'don')
  await openSongs(page)
  await choose(page, 'Matsuri', 'Delete')
  await expect(items(page)).toHaveCount(1)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(items(page)).toHaveCount(2)
  await page.getByRole('button', { name: 'Close songs' }).click()
  await expect(taiko.kuden).toHaveValue('don')

  // Undo also works after closing the list.
  await openSongs(page)
  await choose(page, 'Matsuri', 'Delete')
  await page.getByRole('button', { name: 'Close songs' }).click()
  await expect(taiko.kuden).toHaveValue('')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(taiko.kuden).toHaveValue('don')

  await openSongs(page)
  await choose(page, 'Matsuri', 'Delete')
  await expect(items(page)).toHaveCount(1)
  await taiko.reload()
  await openSongs(page)
  await expect(items(page)).toHaveCount(1)
  await expect(items(page)).toContainText('Other')
})

test('two tabs with different songs do not overwrite each other', async ({ page, taiko, context }) => {
  await write(taiko, 'First', 'don')
  const other = new TaikoPage(await context.newPage())
  await other.open()
  await write(other, 'Second', 'kon')

  await taiko.kuden.fill('don don')
  await expect(other.kuden).toHaveValue('kon')
  await openSongs(page)
  await expect(items(page)).toHaveCount(2)
  await expect(items(page).filter({ hasText: 'First' })).toContainText('don don')
  await expect(items(page).filter({ hasText: 'Second' })).toContainText('kon')
})

test('moves the songs to another device with a backup file', async ({ page, taiko, browser, baseURL }) => {
  await withoutShareSheet(page)
  await taiko.reload()
  await write(taiko, 'Matsuri 祭り', 'don doko\ncan')
  await write(taiko, '', 'kon')
  await expect(page.getByText('2 songs are only in this browser')).toBeVisible()
  const file = await downloadBackup(page)
  await expect(page.getByText(/only in this browser/)).toBeHidden()

  const context = await browser.newContext({ baseURL })
  const phone = new TaikoPage(await context.newPage())
  await phone.open()
  await openSongs(phone.page)
  await loadFile(phone.page, file)
  await expect(phone.page.getByText('2 songs added.')).toBeVisible()
  await phone.page.getByRole('button', { name: /^Matsuri/ }).click()
  await expect(phone.kuden).toHaveValue('don doko\ncan')
  await context.close()
})

test('an old backup does not overwrite a newer song', async ({ page, taiko }) => {
  await withoutShareSheet(page)
  await taiko.reload()
  await write(taiko, 'Matsuri', 'don')
  await openSongs(page)
  const file = await downloadBackup(page)
  await page.getByRole('button', { name: 'Close songs' }).click()
  await taiko.kuden.fill('don kon can')

  await openSongs(page)
  await loadFile(page, file)
  await expect(page.getByText(/1 song differed from yours/)).toBeVisible()
  await expect(items(page)).toHaveCount(2)
  await loadFile(page, file)
  await expect(page.getByText(/1 song already here/)).toBeVisible()
  await expect(items(page)).toHaveCount(2)

  await page.getByRole('button', { name: 'Close songs' }).click()
  await expect(taiko.kuden).toHaveValue('don kon can')
})

test('explains a broken backup and keeps the songs', async ({ page, taiko }) => {
  await write(taiko, 'Matsuri', 'don')
  await openSongs(page)
  for (const text of ['not a backup', '{"v":1,"songs":[{"v":1,"title":"x"']) {
    await loadFile(page, text)
    await expect(page.getByText('This file is not a backup of abc taiko')).toBeVisible()
  }
  await expect(items(page)).toHaveCount(1)
})

test('on phones the backup goes to the share sheet, and counts only when saved', async ({ page, taiko, isMobile }) => {
  test.skip(!isMobile, 'computers download the file')
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'share', {
      configurable: true,
      value: async ({ files }: ShareData) => {
        if ((window as any).cancels) throw new DOMException('', 'AbortError')
        ;(window as any).saved = await files![0].text()
      },
    })
  })
  await taiko.reload()
  await taiko.kuden.fill('don')
  const notice = page.getByText('1 song is only in this browser')

  await page.evaluate(() => void ((window as any).cancels = true))
  await page.getByRole('button', { name: 'Save backup' }).click()
  await expect(notice).toBeVisible()

  await page.evaluate(() => void ((window as any).cancels = false))
  await page.getByRole('button', { name: 'Save backup' }).click()
  await expect(notice).toBeHidden()
  expect(await page.evaluate(() => (window as any).saved)).toContain('"kuden": "don"')

  // A later change needs a new backup.
  await taiko.kuden.fill('don kon')
  await expect(notice).toBeVisible()
})

test('says when the browser does not save', async ({ page, taiko }) => {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('', 'QuotaExceededError')
    }
  })
  await taiko.kuden.fill('don')
  await expect(page.getByText('The browser could not save your last change')).toBeVisible()
  await taiko.expectScore('c')
})

test('the list fits the screen with long titles', async ({ page, taiko }) => {
  await write(taiko, 'Matsuri'.repeat(40), 'don kon '.repeat(100))
  const dialog = await openSongs(page)
  await expect(page.getByRole('button', { name: /^Options for/ })).toBeInViewport({ ratio: 1 })
  expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0)
})

test('the title and its buttons share one line', async ({ page, taiko }) => {
  const title = (await taiko.title.boundingBox())!
  for (const name of ['Songs', 'Share']) {
    const button = (await page.getByRole('button', { name, exact: true }).boundingBox())!
    expect(button.x, name).toBeGreaterThanOrEqual(title.x + title.width)
    expect(button.y, name).toBeLessThan(title.y + title.height)
  }
})
