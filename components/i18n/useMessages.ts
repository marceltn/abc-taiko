import { useSyncExternalStore } from 'react'
import { currentLanguage, DEFAULT_LANGUAGE, messagesIn, subscribe, type Language } from './language'
import type { Messages } from './en'

// The server does not know the reader, so it writes the page in the default
// language, and the browser changes it.
export const useLanguage = (): Language =>
  useSyncExternalStore(subscribe, currentLanguage, () => DEFAULT_LANGUAGE)

export default function useMessages(): Messages {
  return messagesIn(useLanguage())
}
