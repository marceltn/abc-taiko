import { useSyncExternalStore } from 'react'
import { EMPTY_LIBRARY, readLibrary, subscribe, type Library } from '../song/library'

// The server knows no songs, so the page starts empty and fills in the browser.
export default function useLibrary(): Library {
  return useSyncExternalStore(subscribe, readLibrary, () => EMPTY_LIBRARY)
}
