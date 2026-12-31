import { test, expect } from './fixtures'
import { LANGUAGES, messagesIn } from '../components/i18n/language'

const SOURCES = {
  en: 'https://calperformances.org/learn/k-12/pdf/2018-19/2019-KODO-engagement-guide-v3.pdf#page=13',
  ja: 'https://calperformances.org/learn/k-12/pdf/2018-19/2019-KODO-engagement-guide-v3.pdf#page=13',
  'pt-BR': 'https://econtents.sbu.unicamp.br/inpec/index.php/muspop/article/view/19822',
}

for (const { language } of LANGUAGES) {
  test.describe(`the footer in ${language}`, () => {
    test.use({ locale: language })

    test('opens an explanation of kuden in a new tab', async ({ page, context }) => {
      await page.goto('/')
      const link = page.getByRole('link', { name: messagesIn(language).kudenSource.text })
      await expect(link).toHaveAttribute('href', SOURCES[language])
      // Other sites are not reached in the tests, only the address is checked.
      await context.route((url) => url.hostname !== 'localhost', (route) =>
        route.fulfill({ contentType: 'text/html', body: 'source' })
      )
      const opened = context.waitForEvent('page')
      await link.click()
      await expect(await opened).toHaveURL(SOURCES[language])
    })
  })
}

test('the footer has no link to the pages that went offline', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'marcelnakamine' }))
    .toHaveAttribute('href', 'https://github.com/marceltn/abc-taiko')
  await expect(page.locator('a[href*="taikosource.com"], a[href*="nakamine.com.br"]')).toHaveCount(0)
})
