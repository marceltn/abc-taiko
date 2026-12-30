import { useCallback, useEffect, useRef, useState } from 'react'
import { isSamePart, uniqueParts, type Part } from '../song/taikos'
import type { SongNote } from '../song/arrangement'
import createSound, { voiceOf, type TaikoSound } from './sound'
import { BEATS_PER_MEASURE, type Hit, type Stroke } from './takeToKuden'

export interface Take {
  hits: Hit[]
  bpm: number
  // The measures it was for, when it was played up to its end.
  measures?: number
}

export interface Session {
  mode: 'record' | 'listen'
  bpm: number
  // Beats of the song. Without an end, it goes on until it is stopped.
  from: number
  to?: number
  // What sounds meanwhile, by time.
  notes: SongNote[]
}

// Time to take the hands back to the drum before the count-in.
const LEAD_TIME = 500
// Time for the sound to wake up.
const LISTEN_LEAD_TIME = 300
// Sounds are handed to the audio system ahead of time, so that a busy screen
// does not delay them.
const TICK = 25
const LOOKAHEAD = 150
// A last hit may come a little late.
const EXTRA_TIME = 150

interface Running extends Session {
  hits: Hit[]
  // When the beat `from` is.
  start: number
  nextClick: number
  nextNote: number
  timer: ReturnType<typeof setInterval>
}

interface PlayerOptions {
  // What the drum on the screen is, and the taikos of the song.
  part: Part
  parts: Part[]
  onTake: (take: Take) => void
  // beat: where to go on from, or null at the end.
  onPause: (beat: number | null) => void
}

// The clock of the page: plays the song, and records a take after a count-in.
// Times of hits come from the touch and key events themselves, not from when
// React gets to them.
export default function usePlayer(options: PlayerOptions) {
  const [mode, setMode] = useState<Session['mode'] | null>(null)
  // While recording, counted from its first beat and negative during the
  // count-in. While listening, the beat of the song.
  const [beat, setBeat] = useState(0)
  const [hitCount, setHitCount] = useState(0)
  const running = useRef<Running | null>(null)
  const sound = useRef<TaikoSound | null>(null)
  const latest = useRef(options)

  useEffect(() => {
    latest.current = options
  })

  const unlockSound = useCallback(() => {
    sound.current ??= createSound()
    sound.current.unlock()
  }, [])

  const finish = useCallback((isEnd: boolean) => {
    const current = running.current
    if (!current) return
    clearInterval(current.timer)
    running.current = null
    setMode(null)
    const { mode, hits, bpm, from, to, start } = current
    if (mode === 'record') {
      latest.current.onTake({ hits, bpm, ...(isEnd && to !== undefined && { measures: (to - from) / BEATS_PER_MEASURE }) })
    } else {
      // What is already in the audio system still sounds, so it goes on after it.
      const played = Math.max(0, ((performance.now() + LOOKAHEAD - start) * bpm) / 60000)
      latest.current.onPause(isEnd ? null : from + played)
    }
  }, [])

  const stop = useCallback(() => finish(false), [finish])

  const start = useCallback((session: Session) => {
    if (running.current) return
    unlockSound()

    const { mode, bpm, from, to, notes } = session
    const isRecording = mode === 'record'
    const beatLength = 60000 / bpm
    const voices = uniqueParts([...latest.current.parts, latest.current.part])

    const tick = () => {
      const current = running.current
      if (!current) return
      const now = performance.now()
      const timeOf = (beat: number) => current.start + beat * beatLength
      // Skips the sounds missed while the browser was not running the page.
      const isInTime = (at: number) => at > now - TICK

      while (isRecording && timeOf(current.nextClick) < now + LOOKAHEAD) {
        const at = timeOf(current.nextClick)
        const isInside = to === undefined || current.nextClick < to - from
        if (isInTime(at) && isInside) sound.current?.click(at, current.nextClick % BEATS_PER_MEASURE === 0)
        current.nextClick += 1
      }
      while (current.nextNote < notes.length && timeOf(notes[current.nextNote].beat - from) < now + LOOKAHEAD) {
        const { beat, stroke, part } = notes[current.nextNote]
        const at = timeOf(beat - from)
        if (isInTime(at)) sound.current?.note(at, stroke, voiceOf(part, voices))
        current.nextNote += 1
      }

      const beat = (now - current.start) / beatLength
      if (to !== undefined && now >= timeOf(to - from) + (isRecording ? EXTRA_TIME : 0)) return finish(true)
      // The extra time still belongs to the last beat.
      const last = to === undefined ? Infinity : to - from - 1
      setBeat(isRecording ? Math.min(last, Math.max(-BEATS_PER_MEASURE, Math.floor(beat))) : Math.floor(from + Math.max(0, beat)))
    }

    const wait = isRecording ? LEAD_TIME + BEATS_PER_MEASURE * beatLength : LISTEN_LEAD_TIME
    const firstNote = notes.findIndex((note) => note.beat >= from)
    running.current = {
      ...session,
      hits: [],
      start: performance.now() + wait,
      nextClick: -BEATS_PER_MEASURE,
      nextNote: firstNote < 0 ? notes.length : firstNote,
      timer: setInterval(tick, TICK),
    }
    setHitCount(0)
    setBeat(isRecording ? -BEATS_PER_MEASURE : Math.floor(from))
    setMode(mode)
  }, [unlockSound, finish])

  const hit = useCallback((stroke: Stroke, timeStamp: number) => {
    unlockSound()
    const { part, parts } = latest.current
    sound.current?.hit(stroke, voiceOf(part, parts))

    const current = running.current
    if (current?.mode !== 'record') return
    current.hits.push({ stroke, time: timeStamp - current.start })
    setHitCount(current.hits.length)
  }, [unlockSound])

  useEffect(() => {
    // The browser stops the sound and the timers of a hidden page, so the pulse
    // is lost. What was played until then is kept.
    const onVisibilityChange = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange)
      if (running.current) clearInterval(running.current.timer)
      running.current = null
      sound.current?.close()
      sound.current = null
    }
  }, [stop])

  return { mode, beat, hitCount, start, stop, hit, unlockSound }
}

export const notesOfOthers = (notes: SongNote[], part: Part): SongNote[] =>
  notes.filter((note) => !isSamePart(note.part, part))
