import { storageKey } from '@/components/hooks/useStorage'
import type { Song } from './song'

// The song that the main page keeps in this browser.
export const readSavedSong = (): Song => ({
  title: window.localStorage.getItem(storageKey('music-title')) || '',
  kuden: window.localStorage.getItem(storageKey('kuden')) || '',
})

export const replaceSavedSong = ({ title, kuden }: Song) => {
  window.localStorage.setItem(storageKey('music-title'), title)
  window.localStorage.setItem(storageKey('kuden'), kuden)
}
