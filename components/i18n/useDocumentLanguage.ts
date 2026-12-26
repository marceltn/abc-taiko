import { useEffect } from 'react'
import { currentLanguage, LANGUAGE_KEY } from './language'
import { useLanguage } from './useMessages'

// Runs before the page is painted. Whoever may need another language sees
// nothing until it is ready, instead of a flash of English. If the app does not
// start, the page shows anyway.
export const hideUntilTranslated = `(function(){
  var root = document.documentElement, saved = null
  try { saved = localStorage.getItem('${LANGUAGE_KEY}') } catch (e) {}
  if (!saved && /^en/i.test(navigator.language)) return
  root.setAttribute('data-translating', '')
  setTimeout(function(){ root.removeAttribute('data-translating') }, 3000)
})()`

export const HIDE_CSS = 'html[data-translating] body{visibility:hidden}'

// The language of the page also picks the right shapes for Japanese characters
// and the voice of screen readers.
export default function useDocumentLanguage() {
  const language = useLanguage()
  useEffect(() => {
    // The first render still has the language of the server.
    if (language !== currentLanguage()) return
    document.documentElement.lang = language
    document.documentElement.removeAttribute('data-translating')
  }, [language])
}
