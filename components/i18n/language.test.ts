import type * as LibraryModule from '../song/library'
import { chooseLanguage, currentLanguage, currentMessages, languageOfDevice, LANGUAGE_KEY, LANGUAGES, messagesIn } from './language'
import en from './en'

const setDevice = (...languages: string[]) =>
  jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages)

beforeEach(() => window.localStorage.clear())
afterEach(() => jest.restoreAllMocks())

test.each([
  [['ja-JP'], 'ja'],
  [['ja'], 'ja'],
  [['pt-BR', 'en-US'], 'pt-BR'],
  [['pt-PT'], 'pt-BR'],
  [['PT'], 'pt-BR'],
  [['en-GB', 'ja'], 'en'],
  [['fr-FR', 'ja', 'en'], 'ja'],
  [['fr-FR', 'de'], 'en'],
  [['jam'], 'en'],
  [[], 'en'],
])('a device in %j opens in %s', (preferred, language) => {
  expect(languageOfDevice(preferred)).toBe(language)
})

test('the choice of the person comes before the device', () => {
  setDevice('ja-JP')
  expect(currentLanguage()).toBe('ja')
  window.localStorage.setItem(LANGUAGE_KEY, 'en')
  expect(currentLanguage()).toBe('en')
})

test('ignores a saved language that the app does not have', () => {
  setDevice('ja-JP')
  for (const saved of ['', 'xx', 'toString']) {
    window.localStorage.setItem(LANGUAGE_KEY, saved)
    expect(currentLanguage()).toBe('ja')
  }
})

test('keeps the choice on the page when the browser does not save it', () => {
  setDevice('ja-JP')
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('', 'QuotaExceededError')
  })
  chooseLanguage('pt-BR')
  expect(currentLanguage()).toBe('pt-BR')
  expect(currentMessages().songs).toBe('Músicas')
})

test('no text is empty or left in English', () => {
  // The same in both languages on purpose.
  const shared = new Set(['kuden', 'link', 'backup', 'bpm', 'normalNotes'])
  // Two different counts, for the singular and the plural.
  const written = (value: unknown): string =>
    typeof value === 'function' ? [value(1, 9), value(2, 9)].join() : JSON.stringify(value)

  for (const { language } of LANGUAGES.filter(({ language }) => language !== 'en')) {
    for (const [key, value] of Object.entries(messagesIn(language))) {
      expect(written(value)).not.toMatch(/^("")?$/)
      if (!shared.has(key)) {
        expect(`${key}: ${written(value)}`).not.toBe(`${key}: ${written(en[key as keyof typeof en])}`)
      }
    }
  }
})

test('a backup loaded again in another language adds nothing', () => {
  const lib: typeof LibraryModule = require('../song/library')
  chooseLanguage('ja')
  lib.addSong({ title: '', kuden: 'don' })
  const file = [{ id: lib.readLibrary().songs[0].id, title: '', kuden: 'kon', updated: 1 }]
  expect(lib.mergeSongs(file)).toMatchObject({ keptBoth: 1 })
  chooseLanguage('pt-BR')
  expect(lib.mergeSongs(file)).toMatchObject({ keptBoth: 0, alreadyHere: 1 })
})
