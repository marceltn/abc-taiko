import { test, expect } from './fixtures'
import { songToLink } from '../components/song/shareLink'

test('adds a section by the button and draws its name', async ({ taiko, page, baseURL }) => {
  const names = taiko.score.locator('[data-name="part"]')
  await taiko.kuden.fill('don don don')
  await page.getByRole('button', { name: 'Add section' }).click()
  await page.keyboard.type('Parte A')
  await expect(taiko.kuden).toHaveValue('don don don\n\n[Parte A]\n')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.type('kon ran')
  // The missing beat is a rest, and the section has its own line.
  await taiko.expectScore('c c c z | A xA')
  await expect(names).toHaveText('Parte A')
  await expect(names).toBeVisible()
  await expect(taiko.score.locator('.abcjs-top-line')).toHaveCount(2)

  await taiko.reload()
  await expect(names).toHaveText('Parte A')
  await page.goto(songToLink({ title: '', kuden: '[Intro]\ndon\n[Final]\nkon' }, baseURL!)!)
  await taiko.expectScore('c z | A')
  await expect(names).toHaveText(['Intro', 'Final'])
})

test('adds a section in the middle of the song', async ({ taiko, page }) => {
  await taiko.kuden.fill('don\nkon')
  await taiko.kuden.evaluate((field: HTMLTextAreaElement) => field.setSelectionRange(1, 1))
  await page.getByRole('button', { name: 'Add section' }).click()
  await expect(taiko.kuden).toHaveValue('don\n\n[Section]\nkon')
})
