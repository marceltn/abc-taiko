import { parseSections } from '../hooks/kudenToAbc'
import { BEATS_PER_MEASURE, restsBetween } from './takeToKuden'

// Puts a take after a kuden. A take starts on the first beat of a measure, so
// an unfinished last measure is filled with rests first.
export default function addToKuden(kuden: string, take: string): string {
  if (!kuden.trim()) return take

  // Each section starts on a new measure, so only the last one counts.
  const beats = parseSections(kuden).at(-1)!.events.reduce((total, event) => total + event.beats, 0)
  const lastMeasure = beats % BEATS_PER_MEASURE
  const rests = lastMeasure ? restsBetween(lastMeasure, BEATS_PER_MEASURE) : []
  return [[kuden.trimEnd(), ...rests].join(' '), take].join('\n')
}
