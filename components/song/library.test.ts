import type * as LibraryModule from './library'
import { songsFromBackup, songsToBackup } from './backup'

type Lib = typeof LibraryModule

// A fresh copy, as after loading the page again.
const load = (): Lib => {
  let lib: Lib
  jest.isolateModules(() => {
    lib = require('./library')
  })
  return lib!
}

const contents = (lib: Lib) => lib.readLibrary().songs.map(({ title, kuden }) => `${title}: ${kuden}`)
const incoming = (id: string, title: string, kuden: string, updated = 1) => ({ id, title, kuden, updated })

const fillStorage = () =>
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('', 'QuotaExceededError')
  })

beforeEach(() => window.localStorage.clear())
afterEach(() => jest.restoreAllMocks())

describe('the song saved before the library existed', () => {
  test('is in the library, open, and is brought in only once', () => {
    window.localStorage.setItem('@abc-taiko/music-title', 'Matsuri')
    window.localStorage.setItem('@abc-taiko/kuden', 'don doko')
    for (let i = 0; i < 2; i++) {
      const lib = load()
      expect(contents(lib)).toEqual(['Matsuri: don doko'])
      expect(lib.currentSong(lib.readLibrary()).kuden).toBe('don doko')
    }
  })

  test('is kept when it has no title, or is longer than a link allows', () => {
    const kuden = 'don '.repeat(20_000)
    window.localStorage.setItem('@abc-taiko/kuden', kuden)
    load().readLibrary()
    expect(contents(load())).toEqual([`: ${kuden}`])
  })

  test('stays in its old place while it does not fit in the new one', () => {
    window.localStorage.setItem('@abc-taiko/kuden', 'don')
    fillStorage()
    const lib = load()
    expect(contents(lib)).toEqual([': don'])
    expect(lib.readLibrary().saveFailed).toBe(true)
    expect(window.localStorage.getItem('@abc-taiko/kuden')).toBe('don')
  })

  test('does not leave an empty song behind', () => {
    window.localStorage.setItem('@abc-taiko/music-title', '')
    window.localStorage.setItem('@abc-taiko/kuden', '')
    expect(contents(load())).toEqual([])
  })
})

test('says when a change was not saved, and saves it as soon as it can', () => {
  const lib = load()
  lib.updateCurrentSong({ kuden: 'don' })
  const full = fillStorage()
  lib.updateCurrentSong({ kuden: 'don kon' })
  expect(lib.readLibrary().saveFailed).toBe(true)
  expect(contents(load())).toEqual([': don'])

  full.mockRestore()
  lib.openSong(null)
  lib.updateCurrentSong({ kuden: 'can' })
  expect(lib.readLibrary().saveFailed).toBe(false)
  expect(contents(load()).sort()).toEqual([': can', ': don kon'])
})

test('leaves alone a stored song that it cannot read', () => {
  const key = '@abc-taiko/song/abc'
  const newer = '{"v":99,"notes":[]}'
  window.localStorage.setItem(key, newer)
  const lib = load()
  expect(contents(lib)).toEqual([])
  lib.mergeSongs([incoming('abc', 'A', 'don')])
  expect(window.localStorage.getItem(key)).toBe(newer)
  expect(contents(lib)).toEqual(['A (backup): don'])
})

describe('loading a backup', () => {
  test('never changes a song that is here, newer or older', () => {
    for (const updated of [1, Date.now() + 1000]) {
      window.localStorage.clear()
      const lib = load()
      lib.addSong({ title: 'Matsuri', kuden: 'don kon' })
      const { id } = lib.readLibrary().songs[0]
      const file = [incoming(id, 'Matsuri', 'don', updated)]
      expect(lib.mergeSongs(file)).toEqual({ added: 0, keptBoth: 1, alreadyHere: 0 })
      expect(contents(lib).sort()).toEqual(['Matsuri (backup): don', 'Matsuri: don kon'])
      // Loading it again adds nothing.
      expect(lib.mergeSongs(file)).toEqual({ added: 0, keptBoth: 0, alreadyHere: 1 })
      expect(contents(load())).toHaveLength(2)
    }
  })

  test('adds all or nothing when the storage is full', () => {
    const lib = load()
    lib.addSong({ title: 'Mine', kuden: 'don' })
    const setItem = Storage.prototype.setItem
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key, value) {
      if (key.endsWith('b2')) throw new DOMException('', 'QuotaExceededError')
      setItem.call(this, key, value)
    })
    expect(lib.mergeSongs([incoming('b1', 'B1', 'kon'), incoming('b2', 'B2', 'kon')])).toBeNull()
    expect(contents(lib)).toEqual(['Mine: don'])
    expect(contents(load())).toEqual(['Mine: don'])
  })

  test('counts as a backup only if nothing here was missing from one', () => {
    const lib = load()
    lib.mergeSongs([incoming('a', 'A', 'don')])
    expect(lib.songsWithoutBackup(lib.readLibrary())).toEqual([])

    window.localStorage.clear()
    const other = load()
    other.addSong({ title: 'Mine', kuden: 'don' })
    other.mergeSongs([incoming('a', 'A', 'don')])
    expect(other.songsWithoutBackup(other.readLibrary()).map(({ title }) => title)).toContain('Mine')
  })
})

describe('the tempo', () => {
  const song = { title: 'Matsuri', kuden: 'don', tempo: 90 }

  test('is kept in the storage, in a copy and in a backup', () => {
    const lib = load()
    lib.addSong(song)
    lib.duplicateSong(lib.readLibrary().songs[0])
    const { songs } = load().readLibrary()
    expect(songs.map(({ tempo }) => tempo)).toEqual([90, 90])
    expect(songsFromBackup(songsToBackup(songs))).toEqual({ songs, unreadable: 0 })
  })

  test('can be removed', () => {
    const lib = load()
    lib.addSong(song)
    lib.updateCurrentSong({ tempo: undefined })
    expect(load().readLibrary().songs[0]).not.toHaveProperty('tempo')
  })

  test('makes two songs different', () => {
    const lib = load()
    lib.addSong(song)
    lib.addSong({ ...song, tempo: 120 })
    lib.addSong(song)
    expect(contents(lib)).toHaveLength(2)
    const { id } = lib.readLibrary().songs.find(({ tempo }) => tempo === 90)!
    const file = [{ ...song, id, tempo: 60, updated: 1 }]
    expect(lib.mergeSongs(file)).toEqual({ added: 0, keptBoth: 1, alreadyHere: 0 })
    expect(lib.mergeSongs(file)).toEqual({ added: 0, keptBoth: 0, alreadyHere: 1 })
  })
})

describe('the backup file', () => {
  const songs = [incoming('a', '祭り "1"', 'don\ncan', 5), incoming('b', '', 'kon', 7)]

  test('brings every song back as it was', () => {
    expect(songsFromBackup(songsToBackup(songs))).toEqual({ songs, unreadable: 0 })
  })

  // Files already saved must open forever: do not change this text.
  test('opens a file of the first version', () => {
    const file = '{"v":1,"songs":[{"v":1,"title":"Matsuri","kuden":"don","id":"0a1b","updated":1700000000000}]}'
    expect(songsFromBackup(file)).toEqual({
      songs: [{ id: '0a1b', title: 'Matsuri', kuden: 'don', updated: 1700000000000 }],
      unreadable: 0,
    })
  })

  test('refuses what is not a backup', () => {
    for (const text of ['', 'don', 'null', '[]', '{"v":1}', '{"v":1,"songs":{}}', songsToBackup(songs).slice(0, -5), '{"v":1,"songs":[null]}']) {
      expect(songsFromBackup(text)).toEqual({ problem: 'broken' })
    }
    expect(songsFromBackup('{"v":2,"songs":[]}')).toEqual({ problem: 'newer' })
  })

  test('recovers the good songs and distrusts the rest', () => {
    const good = { v: 1, title: 'A', kuden: 'don', id: 'a', updated: 1e300 }
    const bad = [null, 3, { ...good, id: '../x' }, { ...good, id: 4 }, { ...good, kuden: 1 }, { ...good, v: 9 }]
    const file = JSON.stringify({ v: 1, songs: [good, ...bad] })
    // A date in the future would keep the song on top for good.
    expect(songsFromBackup(file, 1000)).toEqual({
      songs: [{ id: 'a', title: 'A', kuden: 'don', updated: 1000 }],
      unreadable: bad.length,
    })
  })
})
