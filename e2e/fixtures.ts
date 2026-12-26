import { test as base, expect, type Locator, type Page } from '@playwright/test'

const PIXEL = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
)

export class TaikoPage {
  readonly title: Locator
  readonly kuden: Locator
  readonly tempo: Locator
  readonly score: Locator

  constructor(readonly page: Page) {
    this.title = page.getByLabel('Music Title')
    this.kuden = page.getByLabel('Kuden')
    this.tempo = page.getByLabel('Tempo')
    this.score = page.getByRole('img', { name: 'Sheet Music' })
  }

  async open() {
    await this.page.goto('/')
    await this.waitUntilReady()
  }

  async reload() {
    await this.page.reload()
    await this.waitUntilReady()
  }

  // The empty score is drawn only after React and abcjs have started.
  private async waitUntilReady() {
    await expect(this.score).toBeAttached()
  }

  // What is drawn, in reading order: c and A are the two note heights, "x"
  // marks a cross-shaped head (rim hit), <> a hollow diamond (rim hit of a half
  // note or longer), z is a rest and | a bar line.
  drawnSymbols(): Promise<string> {
    return this.score.evaluate((svg) =>
      [...svg.querySelectorAll('g[data-name="note"], g[data-name="rest"], g[data-name="bar"]')]
        .map((element) => {
          const { width, height } = element.getBoundingClientRect()
          if (width === 0 && height === 0) return '(invisible)'

          const name = element.getAttribute('data-name')
          if (name === 'bar') return '|'
          if (name === 'rest') return 'z'

          const head = element.querySelector('.abcjs-notehead')
          if (!head) return '(no head)'
          // Round heads are made only of curves, diamonds only of straight lines,
          // and crosses of both.
          const outline = head.getAttribute('d') ?? ''
          const shape = !/l/i.test(outline) ? '' : /c/i.test(outline) ? 'x' : '<>'
          return shape + head.getAttribute('data-name')
        })
        .join(' ')
    )
  }

  async expectScore(symbols: string) {
    await expect.poll(() => this.drawnSymbols()).toBe(symbols)
  }
}

export const test = base.extend<{ taiko: TaikoPage; appErrors: void }>({
  // Every test also fails if the app logs an error, throws, or cannot load one
  // of its own files, even when the page still looks right.
  appErrors: [
    async ({ page, baseURL }, provide) => {
      const errors: string[] = []
      const isOwn = (url: string) => new URL(url).origin === baseURL

      page.on('pageerror', (error) => errors.push(`uncaught: ${error.message}`))
      page.on('console', (message) => {
        // Failed requests are covered below, where outside hosts can be ignored.
        if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
          errors.push(`console: ${message.text()}`)
        }
      })
      page.on('response', (response) => {
        if (isOwn(response.url()) && response.status() >= 400) {
          errors.push(`${response.status()}: ${response.url()}`)
        }
      })

      // Keep the tests independent of other sites: fonts are skipped and the
      // help images, which the server fetches from Wikimedia, are replaced.
      await page.route((url) => url.origin !== baseURL, (route) => route.abort())
      await page.route('**/_next/image?*', (route) =>
        route.fulfill({ contentType: 'image/png', body: PIXEL })
      )

      await provide()
      expect(errors, 'errors reported by the app').toEqual([])
    },
    { auto: true },
  ],

  taiko: async ({ page }, provide) => {
    const taiko = new TaikoPage(page)
    await taiko.open()
    await provide(taiko)
  },
})

export { expect }
