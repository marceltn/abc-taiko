import { useState } from 'react'
import { addSection, arrange, replaceMeasures } from '../song/arrangement'
import { currentSong, readLibrary, updateCurrentSong, updateSong } from '../song/library'
import type { Library } from '../song/library'
import type { Song } from '../song/song'
import type { Place } from './PlaceChooser'
import takeToKuden, { type StepsPerBeat, type TakeResult } from './takeToKuden'
import type { Take } from './usePlayer'

export interface Recorded {
  take: Take
  result: TakeResult
  // Where it is now in the song.
  place: Place & { section: number; to: number }
}

type Content = Pick<Song, 'kuden' | 'tempo'>

interface Edit {
  songId: string
  before: Content
  after: Content
  // What was chosen before it, to go back to.
  place: Place
  recorded?: Recorded
}

// null when nothing was played, and 'no-room' when kuden cannot hold it.
const record = (before: Content, place: Place, take: Take, stepsPerBeat: StepsPerBeat) => {
  const { sections } = arrange(before.kuden)
  const section = place.section ?? sections.length - 1
  const from = place.section === null ? sections[section].measures : place.from
  const isAfterEnd = from >= sections[section].measures

  // Before the end, the other taikos count the empty measures.
  const result = takeToKuden(take.hits, { ...take, stepsPerBeat, keepStart: !isAfterEnd })
  if (result.written === 0) return null
  const to = from + result.measures
  const kuden = replaceMeasures(before.kuden, { section, part: place.part, from, to }, result.kuden)
  if (kuden === null) return 'no-room'
  // The tempo of a take is only right for a song that has none.
  const tempo = before.kuden.trim() ? before.tempo : before.tempo ?? take.bpm
  return { after: { kuden, tempo }, recorded: { take, result, place: { part: place.part, section, from, to } } }
}

// The changes of this page to the open song, which can be undone while nothing
// else changes it.
export default function useSongEdits(library: Library) {
  const [edits, setEdits] = useState<Edit[]>([])
  const [count, setCount] = useState(0)
  const { currentId } = library
  const { kuden, tempo } = currentSong(library)

  const isNow = (edit: Edit | undefined, content: 'before' | 'after') =>
    !!edit && edit.songId === currentId && edit[content].kuden === kuden
  const last = isNow(edits[count - 1], 'after') ? edits[count - 1] : undefined
  const next = isNow(edits[count], 'before') ? edits[count] : undefined

  const add = (edit: Omit<Edit, 'songId' | 'before'>) => {
    updateCurrentSong(edit.after)
    const songId = readLibrary().currentId!
    setEdits([...(last ? edits.slice(0, count) : []), { ...edit, songId, before: { kuden, tempo } }])
    setCount(last ? count + 1 : 1)
  }

  return {
    recorded: last?.recorded,
    canUndo: !!last,
    canRedo: !!next,

    addTake(place: Place, take: Take, stepsPerBeat: StepsPerBeat) {
      const done = record({ kuden, tempo }, place, take, stepsPerBeat)
      if (done && done !== 'no-room') add({ ...done, place })
      return done
    },

    addSection(place: Place, name: string) {
      const after = { kuden: addSection(kuden, name), tempo }
      add({ after, place })
      return arrange(after.kuden).sections.length - 1
    },

    // Writes the last take again, with no need to play it again. The place
    // changes if its measures do.
    roundAgain(stepsPerBeat: StepsPerBeat) {
      if (!last?.recorded) return null
      const done = record(last.before, last.place, last.recorded.take, stepsPerBeat)
      if (!done || done === 'no-room') return done
      updateSong(last.songId, { kuden: done.after.kuden })
      setEdits([...edits.slice(0, count - 1), { ...last, ...done }])
      return done
    },

    undo() {
      if (!last) return null
      const { before, after } = last
      // The tempo may have been chosen after the take.
      updateSong(last.songId, before.tempo === after.tempo ? { kuden: before.kuden } : before)
      setCount(count - 1)
      return last.place
    },

    redo() {
      if (!next) return null
      const { before, after } = next
      updateSong(next.songId, before.tempo === after.tempo ? { kuden: after.kuden } : after)
      setCount(count + 1)
      return next.recorded?.place ?? null
    },
  }
}
