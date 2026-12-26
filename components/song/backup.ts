import type { LibrarySong } from './library'
import { songFromData, songToData } from './song'

// A backup is {v, songs}, where each song is in the format of song.ts, plus the
// id and the time of its last change.
const VERSION = 1

// More than a browser keeps for one site.
export const MAX_BACKUP_BYTES = 20_000_000

export type BackupResult =
  | { songs: LibrarySong[]; unreadable: number }
  | { problem: 'broken' | 'newer' }

export const songsToBackup = (songs: LibrarySong[]): string =>
  JSON.stringify(
    { v: VERSION, songs: songs.map((song) => ({ ...songToData(song), id: song.id, updated: song.updated })) },
    null,
    1
  )

// The file can come from anyone, so nothing in it is trusted. One bad song does
// not stop the others from being recovered.
export const songsFromBackup = (json: string, now = Date.now()): BackupResult => {
  let data: any
  try {
    data = JSON.parse(json)
  } catch {
    return { problem: 'broken' }
  }
  if (typeof data?.v !== 'number' || !Array.isArray(data.songs)) return { problem: 'broken' }
  if (data.v > VERSION) return { problem: 'newer' }

  const songs: LibrarySong[] = []
  for (const item of data.songs) {
    const result = songFromData(item)
    if (!('song' in result) || typeof item.id !== 'string' || !/^[\w-]{1,64}$/.test(item.id)) continue
    const updated = Number.isFinite(item.updated) ? Math.min(Math.max(item.updated, 0), now) : now
    songs.push({ ...result.song, id: item.id, updated })
  }
  const unreadable = data.songs.length - songs.length
  return songs.length === 0 && unreadable > 0 ? { problem: 'broken' } : { songs, unreadable }
}
