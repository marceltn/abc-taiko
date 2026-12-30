import { eventsOf, parseSections } from '../hooks/kudenToAbc'
import { MAIN_PART, isSamePart, partInKuden } from '../song/taikos'
import { BEATS_PER_MEASURE, restsBetween } from './takeToKuden'

// Puts a take after a kuden. A take starts on the first beat of a measure, so
// an unfinished last measure is filled with rests first.
export default function addToKuden(kuden: string, take: string): string {
  if (!kuden.trim()) return take

  // Each section starts on a new measure, so only the last one counts.
  const { passages } = parseSections(kuden).at(-1)!
  const beats = eventsOf(passages, MAIN_PART).reduce((total, event) => total + event.beats, 0)
  const lastMeasure = beats % BEATS_PER_MEASURE
  const rests = lastMeasure ? restsBetween(lastMeasure, BEATS_PER_MEASURE) : []

  // The page plays the main part, so its name goes first when the kuden ends
  // with another one.
  if (!isSamePart(passages.at(-1)!.part, MAIN_PART)) {
    const name = `${partInKuden(MAIN_PART)}:`
    return `${kuden.trimEnd()}\n${[name, ...rests, take].join(' ')}`
  }
  return [[kuden.trimEnd(), ...rests].join(' '), take].join('\n')
}
