import { useCallback, useEffect, useRef, useState } from 'react'
import createSound, { type TaikoSound } from './sound'
import { BEATS_PER_MEASURE, type Hit, type Stroke } from './takeToKuden'

export interface Take {
  hits: Hit[]
  bpm: number
}

// Time to take the hands back to the drum before the count-in.
const LEAD_TIME = 500
// Clicks are handed to the audio system ahead of time, so that a busy screen
// does not delay them.
const TICK = 25
const LOOKAHEAD = 150

interface Recording extends Take {
  firstBeat: number
  nextClick: number
  timer: ReturnType<typeof setInterval>
}

// The clock of a take: count-in, metronome and the time of each hit. Times come
// from the touch and key events themselves, not from when React gets to them.
export default function useTake(onTake: (take: Take) => void) {
  // The current beat, negative during the count-in. null when not recording.
  const [beat, setBeat] = useState<number | null>(null)
  const [hitCount, setHitCount] = useState(0)
  const recording = useRef<Recording | null>(null)
  const sound = useRef<TaikoSound | null>(null)
  const onTakeRef = useRef(onTake)

  useEffect(() => {
    onTakeRef.current = onTake
  }, [onTake])

  const unlockSound = useCallback(() => {
    sound.current ??= createSound()
    sound.current.unlock()
  }, [])

  const stop = useCallback(() => {
    const current = recording.current
    if (!current) return
    clearInterval(current.timer)
    recording.current = null
    setBeat(null)
    onTakeRef.current({ hits: current.hits, bpm: current.bpm })
  }, [])

  const start = useCallback((bpm: number) => {
    if (recording.current) return
    unlockSound()

    const beatLength = 60000 / bpm
    const tick = () => {
      const current = recording.current
      if (!current) return
      const now = performance.now()

      while (current.firstBeat + current.nextClick * beatLength < now + LOOKAHEAD) {
        const at = current.firstBeat + current.nextClick * beatLength
        // Skips the clicks missed while the browser was not running the page.
        if (at > now - TICK) sound.current?.click(at, current.nextClick % BEATS_PER_MEASURE === 0)
        current.nextClick += 1
      }
      setBeat(Math.max(-BEATS_PER_MEASURE, Math.floor((now - current.firstBeat) / beatLength)))
    }

    recording.current = {
      hits: [],
      bpm,
      firstBeat: performance.now() + LEAD_TIME + BEATS_PER_MEASURE * beatLength,
      nextClick: -BEATS_PER_MEASURE,
      timer: setInterval(tick, TICK),
    }
    setHitCount(0)
    setBeat(-BEATS_PER_MEASURE)
  }, [unlockSound])

  const hit = useCallback((stroke: Stroke, timeStamp: number) => {
    unlockSound()
    sound.current?.hit(stroke)

    const current = recording.current
    if (!current) return
    current.hits.push({ stroke, time: timeStamp - current.firstBeat })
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
      if (recording.current) clearInterval(recording.current.timer)
      recording.current = null
      sound.current?.close()
      sound.current = null
    }
  }, [stop])

  return { beat, hitCount, start, stop, hit, unlockSound }
}
