import en, { type Messages } from './en'
import ja from './ja'
import ptBR from './ptBR'

const messages = { en, 'pt-BR': ptBR, ja }

export type Language = keyof typeof messages

export const DEFAULT_LANGUAGE: Language = 'en'

// Each one in its own language, so that anyone can find theirs.
export const LANGUAGES: { language: Language; name: string }[] = [
  { language: 'en', name: 'English' },
  { language: 'pt-BR', name: 'Português (Brasil)' },
  { language: 'ja', name: '日本語' },
]

export const LANGUAGE_KEY = '@abc-taiko/language'

const isLanguage = (value: unknown): value is Language =>
  typeof value === 'string' && Object.hasOwn(messages, value)

// The first language of the device that the app has. A region other than ours,
// such as pt-PT or en-GB, is still the same language.
export const languageOfDevice = (preferred: readonly string[]): Language => {
  for (const tag of preferred) {
    const found = LANGUAGES.find(({ language }) => language.slice(0, 2) === tag.toLowerCase().split('-')[0])
    if (found) return found.language
  }
  return DEFAULT_LANGUAGE
}

// Kept here as well, for browsers that block the storage.
let chosen: Language | null = null
const listeners = new Set<() => void>()
const notify = () => listeners.forEach((listener) => listener())

const readChosen = (): Language | null => {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_KEY)
    if (isLanguage(saved)) return saved
  } catch {
    // Blocked storage.
  }
  return chosen
}

// What the person chose in the app comes before the language of the device.
export const currentLanguage = (): Language =>
  readChosen() ?? languageOfDevice(navigator.languages?.length ? navigator.languages : [navigator.language])

export const chooseLanguage = (language: Language) => {
  chosen = language
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language)
  } catch {
    // The choice lasts until the page is closed.
  }
  notify()
}

const onStorage = ({ key }: StorageEvent) => {
  if (key === null || key === LANGUAGE_KEY) notify()
}

export const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    window.addEventListener('storage', onStorage)
    window.addEventListener('languagechange', notify)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('languagechange', notify)
    }
  }
}

export const messagesIn = (language: Language): Messages => messages[language]

// For code outside of components. Inside them, use useMessages.
export const currentMessages = (): Messages => messagesIn(currentLanguage())
