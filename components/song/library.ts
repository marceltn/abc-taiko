import { isExampleSong } from './exampleSong'
import { isSameSong, songFromData, songToData, type Song } from './song'
import type { Messages } from '../i18n/en'
import { currentMessages, LANGUAGES, messagesIn } from '../i18n/language'

// The songs kept in this browser. Each one has its own storage key, so that two
// tabs writing different songs never overwrite each other.
export interface LibrarySong extends Song {
  id: string
  // When the song was last changed, in milliseconds.
  updated: number
}

export interface Library {
  // The last changed first.
  songs: LibrarySong[]
  // The song open in the editor. null is a new song with nothing written yet.
  currentId: string | null
  // When the last backup was made, or 0.
  lastBackup: number
  // The browser refused to save, so the last change is only on the screen.
  saveFailed: boolean
}

export const SONG_PREFIX = '@abc-taiko/song/'
const CURRENT_KEY = '@abc-taiko/current-song'
const BACKUP_KEY = '@abc-taiko/last-backup'
// Until the library existed, the page kept a single song here.
const OLD_TITLE_KEY = '@abc-taiko/music-title'
const OLD_KUDEN_KEY = '@abc-taiko/kuden'

export const EMPTY_LIBRARY: Library = { songs: [], currentId: null, lastBackup: 0, saveFailed: false }

let library: Library | null = null
const listeners = new Set<() => void>()
// Songs whose last change the browser refused to save. Tried again on every save.
const unsaved = new Set<string>()

const change = (changes: Partial<Library>) => {
  library = { ...readLibrary(), ...changes }
  listeners.forEach((listener) => listener())
}

const newestFirst = (songs: LibrarySong[]) => [...songs].sort((a, b) => b.updated - a.updated)

const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => byte.toString(16).padStart(2, '0')).join('')

// Browsers throw when the storage is full or blocked.
const write = (key: string, value: string): boolean => {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

const remove = (key: string) => {
  try {
    window.localStorage.removeItem(key)
  } catch {
    // Blocked storage has nothing to remove.
  }
}

const writeSong = ({ id, updated, ...song }: LibrarySong): boolean =>
  write(SONG_PREFIX + id, JSON.stringify({ ...songToData(song), updated }))

const parseSong = (id: string, json: string): LibrarySong | null => {
  try {
    const data = JSON.parse(json)
    const result = songFromData(data)
    return 'song' in result ? { ...result.song, id, updated: Number(data.updated) || 0 } : null
  } catch {
    return null
  }
}

// A song that cannot be read is left out of the list, but stays in the storage.
const readStorage = () => {
  const songs: LibrarySong[] = []
  for (const key of Object.keys(window.localStorage)) {
    if (!key.startsWith(SONG_PREFIX)) continue
    const song = parseSong(key.slice(SONG_PREFIX.length), window.localStorage.getItem(key) ?? '')
    if (song) songs.push(song)
  }
  return {
    songs: newestFirst(songs),
    lastBackup: Number(window.localStorage.getItem(BACKUP_KEY)) || 0,
  }
}

// Brings in the single song of the page before the library. It leaves the old
// place only once it is safe in the new one.
const moveOldSong = () => {
  const title = window.localStorage.getItem(OLD_TITLE_KEY) ?? ''
  const kuden = window.localStorage.getItem(OLD_KUDEN_KEY) ?? ''
  if (title.trim() || kuden.trim()) {
    const song = { id: newId(), title, kuden, updated: Date.now() }
    if (!writeSong(song)) {
      unsaved.add(song.id)
      return song
    }
    write(CURRENT_KEY, song.id)
  }
  window.localStorage.removeItem(OLD_TITLE_KEY)
  window.localStorage.removeItem(OLD_KUDEN_KEY)
  return null
}

export const readLibrary = (): Library => {
  if (library) return library
  try {
    const stuckSong = moveOldSong()
    const stored = readStorage()
    const currentId = stuckSong?.id ?? window.localStorage.getItem(CURRENT_KEY)
    const songs = stuckSong ? [stuckSong, ...stored.songs] : stored.songs
    library = {
      ...stored,
      songs,
      currentId: songs.some(({ id }) => id === currentId) ? currentId : null,
      saveFailed: !!stuckSong,
    }
  } catch {
    // The storage is blocked: the page still works, but keeps nothing.
    library = { ...EMPTY_LIBRARY, saveFailed: true }
  }
  return library
}

// Another tab, or this page while it was asleep, may have changed the songs. A
// text that could not be saved exists only here, so it is not dropped.
const refresh = () => {
  if (!library || library.saveFailed) return
  const { currentId } = library
  const stored = readStorage()
  change({ ...stored, currentId: stored.songs.some(({ id }) => id === currentId) ? currentId : null })
}

const onStorage = ({ key }: StorageEvent) => {
  if (key === null || key === BACKUP_KEY || key.startsWith(SONG_PREFIX)) refresh()
}
const onVisible = () => {
  if (document.visibilityState === 'visible') refresh()
}

export const subscribe = (listener: () => void) => {
  if (listeners.size === 0) {
    window.addEventListener('storage', onStorage)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onVisible)
  }
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener('storage', onStorage)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', onVisible)
    }
  }
}

const saveSong = (song: LibrarySong, changes: Partial<Library> = {}) => {
  const others = readLibrary().songs.filter(({ id }) => id !== song.id)
  const songs = newestFirst([song, ...others])
  unsaved.add(song.id)
  for (const each of songs) {
    if (unsaved.has(each.id) && writeSong(each)) unsaved.delete(each.id)
  }
  change({ songs, saveFailed: unsaved.size > 0, ...changes })
}

export const currentSong = ({ songs, currentId }: Library): Song =>
  songs.find(({ id }) => id === currentId) ?? { title: '', kuden: '' }

export const openSong = (id: string | null) => {
  write(CURRENT_KEY, id ?? '')
  change({ currentId: id })
}

const openNewSong = (song: Song) => {
  const id = newId()
  write(CURRENT_KEY, id)
  saveSong({ ...song, id, updated: Date.now() }, { currentId: id })
}

// Adds a song and opens it. The same song is not added twice.
export const addSong = (song: Song) => {
  const same = readLibrary().songs.find((each) => isSameSong(each, song))
  if (same) openSong(same.id)
  else openNewSong(song)
}

export const updateSong = (id: string, changes: Partial<Song>) => {
  const song = readLibrary().songs.find((song) => song.id === id)
  if (song) saveSong({ ...song, ...changes, updated: Date.now() })
}

// A new song enters the library with its first letter.
export const updateCurrentSong = (changes: Partial<Song>) => {
  const { currentId } = readLibrary()
  if (currentId) updateSong(currentId, changes)
  else openNewSong({ title: '', kuden: '', ...changes })
}

export const duplicateSong = (song: Song) =>
  saveSong({ ...song, id: newId(), title: song.title.trim() && currentMessages().copyOf(song.title), updated: Date.now() })

export const deleteSong = (id: string) => {
  const { songs, currentId } = readLibrary()
  remove(SONG_PREFIX + id)
  unsaved.delete(id)
  change({ songs: songs.filter((song) => song.id !== id), saveFailed: unsaved.size > 0 })
  if (id === currentId) openSong(null)
}

export const restoreSong = (song: LibrarySong) => saveSong(song)

export const songsWithoutBackup = ({ songs, lastBackup }: Library): LibrarySong[] =>
  songs.filter(
    (song) =>
      song.updated > lastBackup &&
      (song.title.trim() || song.kuden.trim()) &&
      // The page always has the example.
      !isExampleSong(song)
  )

export const markBackup = (time: number) => {
  write(BACKUP_KEY, String(time))
  change({ lastBackup: time })
}

// Also true for a song that is stored but that this version cannot read.
const isStored = (id: string): boolean => {
  try {
    return window.localStorage.getItem(SONG_PREFIX + id) !== null
  } catch {
    return false
  }
}

export interface MergeResult {
  added: number
  // Songs that differ from the one here: both are kept.
  keptBoth: number
  alreadyHere: number
}

// Adds the songs of a backup without ever changing one that is here. All of
// them are added, or none: null means that they do not fit in the storage.
export const mergeSongs = (incoming: LibrarySong[]): MergeResult | null => {
  const before = readLibrary()
  const result: MergeResult = { added: 0, keptBoth: 0, alreadyHere: 0 }
  const toAdd: LibrarySong[] = []
  const has = (song: Song) => before.songs.some((each) => isSameSong(each, song))

  for (const song of incoming) {
    const isTaken = isStored(song.id) || [...before.songs, ...toAdd].some(({ id }) => id === song.id)
    const titleIn = ({ untitled }: Messages) => `${song.title.trim() || untitled} (backup)`
    const backupTitle = titleIn(currentMessages())
    // The file may have been loaded before in another language.
    const isLoaded = LANGUAGES.some(({ language }) => has({ ...song, title: titleIn(messagesIn(language)) }))
    if (has(song) || (isTaken && isLoaded)) {
      result.alreadyHere++
    } else if (isTaken) {
      toAdd.push({ ...song, id: newId(), title: backupTitle })
      result.keptBoth++
    } else {
      toAdd.push(song)
      result.added++
    }
  }

  if (!toAdd.every(writeSong)) {
    toAdd.forEach(({ id }) => remove(SONG_PREFIX + id))
    return null
  }
  change({ songs: newestFirst([...toAdd, ...before.songs]) })
  // Everything here is now in a file, unless something was missing from one.
  if (songsWithoutBackup(before).length === 0) markBackup(Date.now())
  return result
}
