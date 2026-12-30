import { hasSections, hasTaikoNames, hasTaikoNumbers } from '../hooks/kudenToAbc'

// The one format for a whole song, for links, the library and backup files. New fields can be added freely: they must be optional when read, so
// that old songs keep opening. Raise the version only for a change that would
// make older code show the song wrongly.
export interface Song {
  title: string
  kuden: string
  // Quarter notes per minute. Missing when the writer did not set one.
  tempo?: number
}

// Version 2 is a song with sections: code made for version 1 would draw their
// names as notes. A song without sections is still written as version 1, so it
// also opens where the page was not reloaded yet.
const VERSION = 1
const VERSION_WITH_SECTIONS = 2
// Version 3 is a song that names its taikos, which older code would also draw as
// notes.
const VERSION_WITH_TAIKOS = 3
// Version 4 has a number after a taiko, such as "okedo 2:".
const VERSION_WITH_NUMBERS = 4

const versionFor = (kuden: string): number => {
  if (hasTaikoNumbers(kuden)) return VERSION_WITH_NUMBERS
  if (hasTaikoNames(kuden)) return VERSION_WITH_TAIKOS
  return hasSections(kuden) ? VERSION_WITH_SECTIONS : VERSION
}

// Far beyond a real song, and still quick to draw on a phone.
export const MAX_KUDEN_LENGTH = 30_000
export const MAX_TITLE_LENGTH = 300
export const MAX_TEMPO = 999

export type SongProblem = 'broken' | 'newer' | 'too-long'
export type SongResult = { song: Song } | { problem: SongProblem }

export const isTooLong = ({ title, kuden }: Song): boolean =>
  title.length > MAX_TITLE_LENGTH || kuden.length > MAX_KUDEN_LENGTH

const isTempo = (tempo: unknown): tempo is number =>
  Number.isInteger(tempo) && (tempo as number) >= 1 && (tempo as number) <= MAX_TEMPO

export const isSameSong = (a: Song, b: Song): boolean =>
  a.title === b.title && a.kuden === b.kuden && a.tempo === b.tempo

// Without a tempo, the data is the same as before the tempo existed.
export const songToData = ({ title, kuden, tempo }: Song) => ({
  v: versionFor(kuden),
  title,
  kuden,
  ...(tempo !== undefined && { tempo }),
})

export const songToJson = (song: Song): string => JSON.stringify(songToData(song))

// The data can come from anyone, so nothing in it is trusted. The length is
// left to the caller: a song already on the device must open whatever its size.
export const songFromData = (data: any): { song: Song } | { problem: 'broken' | 'newer' } => {
  if (typeof data?.v !== 'number') return { problem: 'broken' }
  if (data.v > VERSION_WITH_NUMBERS) return { problem: 'newer' }

  const { title = '', kuden, tempo } = data
  if (typeof title !== 'string' || typeof kuden !== 'string') return { problem: 'broken' }
  // A wrong tempo is left out: it is no reason to lose the notes.
  return { song: { title, kuden, ...(isTempo(tempo) && { tempo }) } }
}

export const songFromJson = (json: string): SongResult => {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return { problem: 'broken' }
  }

  const result = songFromData(data)
  return 'song' in result && isTooLong(result.song) ? { problem: 'too-long' } : result
}
