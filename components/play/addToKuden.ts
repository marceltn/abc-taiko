import { eventsOf, parseSections } from '../hooks/kudenToAbc'
import { MAIN_TAIKO } from '../song/taikos'
import { BEATS_PER_MEASURE, restsBetween } from './takeToKuden'

// Puts a take after a kuden. A take starts on the first beat of a measure, so
// an unfinished last measure is filled with rests first.
export default function addToKuden(kuden: string, take: string): string {
  if (!kuden.trim()) return take

  // Each section starts on a new measure, so only the last one counts.
  const { passages } = parseSections(kuden).at(-1)!
  const beats = eventsOf(passages, MAIN_TAIKO).reduce((total, event) => total + event.beats, 0)
  const lastMeasure = beats % BEATS_PER_MEASURE
  const rests = lastMeasure ? restsBetween(lastMeasure, BEATS_PER_MEASURE) : []

  // The page plays the main taiko, so its name goes first when the kuden ends
  // with another one.
  if (passages.at(-1)!.taiko !== MAIN_TAIKO) {
    const name = `${MAIN_TAIKO.name.toLowerCase()}:`
    return `${kuden.trimEnd()}\n${[name, ...rests, take].join(' ')}`
  }
  return [[kuden.trimEnd(), ...rests].join(' '), take].join('\n')
}
