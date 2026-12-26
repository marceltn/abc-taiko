// The one format for a whole song, for links, the library and backup files. New fields can be added freely: they must be optional when read, so
// that old songs keep opening. Raise the version only for a change that would
// make older code show the song wrongly.
export interface Song {
  title: string
  kuden: string
}

const VERSION = 1

// Far beyond a real song, and still quick to draw on a phone.
export const MAX_KUDEN_LENGTH = 30_000
export const MAX_TITLE_LENGTH = 300

export type SongProblem = 'broken' | 'newer' | 'too-long'
export type SongResult = { song: Song } | { problem: SongProblem }

export const isTooLong = ({ title, kuden }: Song): boolean =>
  title.length > MAX_TITLE_LENGTH || kuden.length > MAX_KUDEN_LENGTH

export const songToData = ({ title, kuden }: Song) => ({ v: VERSION, title, kuden })

export const songToJson = (song: Song): string => JSON.stringify(songToData(song))

// The data can come from anyone, so nothing in it is trusted. The length is
// left to the caller: a song already on the device must open whatever its size.
export const songFromData = (data: any): { song: Song } | { problem: 'broken' | 'newer' } => {
  if (typeof data?.v !== 'number') return { problem: 'broken' }
  if (data.v > VERSION) return { problem: 'newer' }

  const { title = '', kuden } = data
  if (typeof title !== 'string' || typeof kuden !== 'string') return { problem: 'broken' }
  return { song: { title, kuden } }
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
