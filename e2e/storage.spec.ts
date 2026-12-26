import { test, expect } from './fixtures'

test('starts empty on the first visit', async ({ taiko }) => {
  await expect(taiko.title).toHaveValue('')
  await expect(taiko.kuden).toHaveValue('')
  await taiko.expectScore('')
})

test('keeps the kuden, the title and the score after a reload', async ({ taiko }) => {
  await taiko.title.fill('Matsuri')
  await taiko.kuden.fill('don doko\ncan ran kon')
  await taiko.expectScore('c c A xc xA | A')

  // Twice, because loading the page also writes to the storage.
  for (let i = 0; i < 2; i++) {
    await taiko.reload()
    await expect(taiko.title).toHaveValue('Matsuri')
    await expect(taiko.kuden).toHaveValue('don doko\ncan ran kon')
    await expect(taiko.score.locator('[data-name="title"]')).toHaveText('Matsuri')
    await taiko.expectScore('c c A xc xA | A')
  }
})

test('does not bring back text that was cleared', async ({ taiko }) => {
  await taiko.title.fill('Matsuri')
  await taiko.kuden.fill('don')
  await taiko.reload()
  await expect(taiko.kuden).toHaveValue('don')

  await taiko.title.clear()
  await taiko.kuden.clear()
  await taiko.reload()
  await expect(taiko.title).toHaveValue('')
  await expect(taiko.kuden).toHaveValue('')
})
