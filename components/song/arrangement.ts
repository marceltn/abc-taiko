import { REST, drawnSections, eventsOf, partsIn, type KudenEvent, type Section } from '../hooks/kudenToAbc'
import { MAIN_PART, isSamePart, partInKuden, uniqueParts, type Part } from './taikos'
import { BEATS_PER_MEASURE, restsBetween, type Stroke } from '../play/takeToKuden'

const STROKES: Record<string, Stroke> = { c: 'don', A: 'kon', '!style=x!c': 'can', '!style=x!A': 'ran' }

export interface SongNote {
  // After the first beat of the song.
  beat: number
  stroke: Stroke
  part: Part
  // Where it is in the kuden.
  from: number
  to: number
}

export interface ArrangedSection {
  name: string
  // Measures before it in the song, and in it.
  start: number
  measures: number
}

export interface Arrangement {
  sections: ArrangedSection[]
  measures: number
  // Those that play something.
  parts: Part[]
  // By time.
  notes: SongNote[]
}

const beatsOf = (events: KudenEvent[]) => events.reduce((total, { beats }) => total + beats, 0)

const withStarts = (events: KudenEvent[]) => {
  let start = 0
  return events.map((event) => {
    const placed = { ...event, start, end: start + event.beats }
    start = placed.end
    return placed
  })
}

const measuresOf = ({ passages }: Section) =>
  Math.max(...uniqueParts(passages.map(({ part }) => part)).map((part) =>
    Math.ceil(beatsOf(eventsOf(passages, part)) / BEATS_PER_MEASURE)
  ))

// When each hit of the song sounds, with the same measures as the score.
export const arrange = (kuden: string): Arrangement => {
  const notes: SongNote[] = []
  let measures = 0
  const drawn = drawnSections(kuden)
  const sections = drawn.map((section) => {
    const start = measures
    for (const part of partsIn([section])) {
      for (const { symbol, start: beat, from, to } of withStarts(eventsOf(section.passages, part))) {
        if (symbol !== REST) notes.push({ beat: start * BEATS_PER_MEASURE + beat, stroke: STROKES[symbol], part, from, to })
      }
    }
    const own = measuresOf(section)
    measures += own
    return { name: section.name.trim(), start, measures: own }
  })
  return { sections, measures, parts: partsIn(drawn), notes: notes.sort((a, b) => a.beat - b.beat) }
}

// null when no rests are that short.
const restWords = (from: number, to: number): string[] | null => {
  const length = to - from
  if (length === 0) return []
  if (length % 0.125 || length === 0.125) return null
  if (length % 0.25) return ['s.', ...restWords(from + 0.375, to)!]
  // A position between the sixteenths has no beat to keep apart.
  return from % 0.25 ? restsBetween(0, length) : restsBetween(from, to)
}

const HIT_LENGTHS: [number, (stroke: Stroke) => string][] = [
  [4, (stroke) => `${stroke}nn`],
  [2, (stroke) => `${stroke}n`],
  [1, (stroke) => stroke],
  [0.5, (stroke) => stroke.slice(0, 2)],
  [0.25, (stroke) => stroke[0]],
  [0.125, (stroke) => `${stroke[0]}/2`],
  [0.0625, (stroke) => `${stroke[0]}/4`],
]

// A hit or rest from one beat to another. When no word has that length, a hit is
// written shorter, with rests after it.
const wordsFor = (symbol: string, from: number, to: number): string[] | null => {
  if (symbol === REST) return restWords(from, to)
  for (const [length, spell] of HIT_LENGTHS) {
    for (const [beats, dot] of [[length * 1.5, '.'], [length, '']] as const) {
      const rests = from + beats <= to && restWords(from + beats, to)
      if (rests) return [spell(STROKES[symbol]) + dot, ...rests]
    }
  }
  return null
}

const isWholeAs = (a: KudenEvent[], b: KudenEvent[]) =>
  a.length === b.length && a.every(({ symbol, beats }, i) => symbol === b[i].symbol && beats === b[i].beats)

const hitsIn = (events: KudenEvent[], from: number, to: number) =>
  withStarts(events)
    .filter(({ symbol, start }) => symbol !== REST && start >= from && start < to)
    .map(({ symbol, start }) => `${start - from} ${symbol}`)
    .join()

interface Place {
  // Of drawnSections.
  section: number
  part: Part
  // Measures of the section, from 0. The one at `to` is not replaced.
  from: number
  to: number
}

// The text can have anything between its words, so the result is read again:
// only what was asked for may be different.
const isOnlyChange = (before: string, after: string, { section, part, from, to }: Place, take: KudenEvent[]) => {
  const old = drawnSections(before)
  const now = drawnSections(after)
  if (old.length !== now.length) return false
  return old.every(({ name, passages }, i) => {
    const next = now[i].passages
    if (now[i].name !== name) return false
    return uniqueParts([...partsIn([old[i]]), ...partsIn([now[i]])]).every((each) => {
      const a = eventsOf(passages, each)
      const b = eventsOf(next, each)
      if (i !== section || !isSamePart(each, part)) return isWholeAs(a, b)
      const start = from * BEATS_PER_MEASURE
      const end = to * BEATS_PER_MEASURE
      return (
        hitsIn(a, 0, start) === hitsIn(b, 0, start) &&
        hitsIn(a, end, Infinity) === hitsIn(b, end, Infinity) &&
        hitsIn(b, start, end) === hitsIn(take, 0, Infinity) &&
        beatsOf(b) >= end
      )
    })
  })
}

// Puts a take in place of some measures of one taiko. All the rest of the text
// stays as it is. The take must fill its measures. null when kuden has no way to
// write the result.
export const replaceMeasures = (kuden: string, place: Place, take: string): string | null => {
  const section = drawnSections(kuden)[place.section]
  const { part } = place
  const start = place.from * BEATS_PER_MEASURE
  const end = place.to * BEATS_PER_MEASURE
  const own = section.passages.filter((passage) => isSamePart(passage.part, part))
  const events = withStarts(own.flatMap(({ events }) => events))
  const replaced = events.filter((event) => event.end > start && event.start < end)
  const takeEvents = drawnSections(take)[0].passages[0].events

  // What to put, and in place of what.
  const edits: { from: number; to: number; text: string }[] = []
  if (replaced.length > 0) {
    const first = replaced[0]
    const last = replaced.at(-1)!
    // A note that comes from the measure before ends at the bar line, and the
    // rest of one that goes past the end is silent.
    const head = first.start < start ? wordsFor(first.symbol, first.start, start) : []
    let body = take
    let tail = last.end > end ? restWords(end, last.end) : []
    if (!tail) {
      const final = takeEvents.at(-1)!
      body = take.slice(0, final.from).trimEnd()
      tail = wordsFor(final.symbol, end - final.beats, last.end)
    }
    if (!head || !tail) return null

    for (const { events } of own) {
      const inside = events.filter(({ from }) => replaced.some((event) => event.from === from))
      if (inside.length === 0) continue
      const text = edits.length === 0 ? [...head, body, ...tail].filter(Boolean).join(' ') : ''
      edits.push({ from: inside[0].from, to: inside.at(-1)!.to, text })
    }
  } else {
    const length = beatsOf(events)
    const barLine = Math.min(start, Math.ceil(length / BEATS_PER_MEASURE) * BEATS_PER_MEASURE)
    const fill = restWords(length, barLine)
    if (!fill) return null
    // One word for each measure in which the taiko waits.
    const wait = Array((start - barLine) / BEATS_PER_MEASURE).fill('x4')
    const passage = own.findLast(({ events }) => events.length > 0)
    const isAlone = isSamePart(part, MAIN_PART) && section.passages.length === 1
    const position = kuden.slice(0, passage || isAlone ? (passage ?? own[0]).to : section.to).trimEnd().length
    const lineStart = position > 0 ? '\n' : ''
    const text = passage
      ? [...fill, ...wait].map((word) => ` ${word}`).join('') + `\n${take}`
      : `${lineStart}${isAlone ? '' : `${partInKuden(part)}: `}${[...wait, take].join(' ')}`
    edits.push({ from: position, to: position, text })
  }

  // Lines apart when words side by side would be read as another one.
  for (const space of ['', '\n']) {
    const result = edits.reduceRight(
      (text, edit) => text.slice(0, edit.from) + (edit.text && space + edit.text + space) + text.slice(edit.to),
      kuden
    )
    if (isOnlyChange(kuden, result, place, takeEvents)) return result
  }
  return null
}

// A name that the kuden can hold, or nothing.
export const cleanName = (name: string): string => name.replace(/[[\]:：\s]+/g, ' ').trim()

export const addSection = (kuden: string, name: string): string => {
  const before = kuden.trimEnd()
  return `${before && `${before}\n\n`}[${name}]\n`
}
