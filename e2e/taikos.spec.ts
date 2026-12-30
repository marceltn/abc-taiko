import { test, expect, type TaikoPage } from './fixtures'
import { songToLink } from '../components/song/shareLink'

const noteCount = (taiko: TaikoPage) => taiko.score.locator('g[data-name="note"]')

test('adds a taiko by the button and draws it under the okedo', async ({ taiko, page, isMobile, baseURL }) => {
  const press = (name: string, role: 'button' | 'menuitem') => {
    const target = page.getByRole(role, { name, exact: true })
    return isMobile ? target.tap() : target.click()
  }
  await taiko.kuden.fill('don don don don')
  await press('Add taiko', 'button')
  await press('Shime', 'menuitem')
  await expect(taiko.kuden).toBeFocused()
  await page.keyboard.type('doko doko don')
  await expect(taiko.kuden).toHaveValue('don don don don\nshime: doko doko don')
  await taiko.expectScore('c c c c | c A c A c z |')
  await expect(taiko.score).toContainText('Okedo')
  await expect(taiko.score).toContainText('Shime')
  await expect(taiko.score.locator('.current-note')).toHaveCount(1)
  await expect(noteCount(taiko).nth(8)).toHaveClass(/current-note/)

  // The same beat is at the same place in both lines.
  const boxes = await Promise.all([0, 4, 2, 8].map((i) => noteCount(taiko).nth(i).locator('.abcjs-notehead').boundingBox()))
  expect(boxes[1]!.x).toBeCloseTo(boxes[0]!.x, 0)
  expect(boxes[3]!.x).toBeCloseTo(boxes[2]!.x, 0)
  expect(boxes[1]!.y).toBeGreaterThan(boxes[0]!.y)

  await taiko.reload()
  await taiko.expectScore('c c c c | c A c A c z |')
  await page.goto(songToLink({ title: '', kuden: 'can\nshime: kon' }, baseURL!)!)
  await taiko.expectScore('xc z | A z |')
})

test('a tap on a note of any taiko finds it in the text', async ({ taiko, isMobile, page }) => {
  await taiko.kuden.fill('[A]\ndon don don do donn\nshime: doko don can don don')
  await taiko.expectScore('c c c c c | c z z | c A c xc c | c z |')
  const head = (await noteCount(taiko).nth(9).locator('.abcjs-notehead').boundingBox())!
  const [x, y] = [head.x + 2, head.y + 2]
  await (isMobile ? page.touchscreen.tap(x, y) : page.mouse.click(x, y))
  const selected = () =>
    taiko.kuden.evaluate((field: HTMLTextAreaElement) => field.value.slice(field.selectionStart, field.selectionEnd))
  await expect.poll(selected).toBe('can')
})

test('adds a second okedo with a name and its own line', async ({ taiko, page, isMobile, baseURL }) => {
  const press = (name: string, role: 'button' | 'menuitem') => {
    const target = page.getByRole(role, { name, exact: true })
    return isMobile ? target.tap() : target.click()
  }
  const items = page.getByRole('menuitem')
  await press('Add taiko', 'button')
  await expect(items).toHaveText(['Okedo', 'Shime', 'Oodaiko'])
  await page.keyboard.press('Escape')
  await expect(items).toHaveCount(0)

  await taiko.kuden.fill('don don don don')
  await press('Add taiko', 'button')
  await press('Another Okedo', 'menuitem')
  await page.keyboard.type('Ana')
  await expect(taiko.kuden).toHaveValue('don don don don\nokedo Ana: ')
  await page.keyboard.press('End')
  await page.keyboard.type('kon can')
  const kuden = 'don don don don\nokedo Ana: kon can'
  await expect(taiko.kuden).toHaveValue(kuden)
  await taiko.expectScore('c c c c | A xc z |')
  await expect(taiko.score).toContainText('Ana')

  // In a new section, the same one is ready to be chosen.
  await press('Add section', 'button')
  await press('Add taiko', 'button')
  await expect(items).toHaveText(['Okedo', 'Okedo Ana', 'Another Okedo', 'Shime', 'Oodaiko'])
  await press('Okedo Ana', 'menuitem')
  await page.keyboard.type('ran')
  await expect(taiko.kuden).toHaveValue(`${kuden}\n\n[Section]\nokedo Ana: ran`)
  await taiko.expectScore('c c c c | A xc z | z | xA z |')

  await page.goto(songToLink({ title: '', kuden }, baseURL!)!)
  await taiko.expectScore('c c c c | A xc z |')
  await expect(taiko.score).toContainText('Ana')
})
