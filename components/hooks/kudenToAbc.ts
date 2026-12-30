import { MAIN_PART, TAIKOS, isSamePart, uniqueParts, type Part, type Taiko } from '../song/taikos'

const beatsPerMeasure = 4
const MEASURES_PER_LINE = 4

interface Sound {
  symbol: string
  beats: number
}

// Where the text of a hit or rest is, from its first character to just after
// its last.
export interface KudenEvent extends Sound {
  from: number
  to: number
}

// Ties a hit or rest in the kuden to what was written for it in the abc.
export interface NotePlace {
  from: number
  to: number
  // More than one when the note goes on in the next line, because another taiko
  // may be written between them.
  written: { abcFrom: number; abcTo: number }[]
}

export const REST = 'z'

// The spelling of a hit sets its length: donnn, donn, don, do, d, d/2 and d/4
// go from a whole note to a sixty-fourth, each half as long as the one before.
const hits = [
  { letter: 'd', vowel: 'o', symbol: 'c' },
  { letter: 'k', vowel: 'o', symbol: 'A' },
  { letter: 'c', vowel: 'a', symbol: '!style=x!c' },
  { letter: 'r', vowel: 'a', symbol: '!style=x!A' },
]

const dictionary: Record<string, Sound> = {
  'x//': { symbol: REST, beats: 0.25 },
  s: { symbol: REST, beats: 0.25 },
  'x/': { symbol: REST, beats: 0.5 },
  su: { symbol: REST, beats: 0.5 },
  x4: { symbol: REST, beats: 4 },
  x3: { symbol: REST, beats: 3 },
  x2: { symbol: REST, beats: 2 },
  x1: { symbol: REST, beats: 1 },
  x: { symbol: REST, beats: 1 },
  m: { symbol: REST, beats: 1 },
}

for (const { letter, vowel, symbol } of hits) {
  const syllable = letter + vowel
  dictionary[`${syllable}nnn`] = { symbol, beats: 4 }
  dictionary[`${syllable}nn`] = { symbol, beats: 2 }
  dictionary[`${syllable}n`] = { symbol, beats: 1 }
  dictionary[syllable] = { symbol, beats: 0.5 }
  dictionary[letter] = { symbol, beats: 0.25 }
  dictionary[`${letter}/2`] = { symbol, beats: 0.125 }
  dictionary[`${letter}/4`] = { symbol, beats: 0.0625 }
}

// Every spelling of a hit or rest, for the tests of the example and the guide.
export const SPELLINGS = Object.keys(dictionary)

// Longest spelling first, so that "donn" is not read as "don" or "do".
const tokens = [...SPELLINGS].sort((a, b) => b.length - a.length)
const tokenRegex = new RegExp(`(${tokens.join('|')})`)

// A dot makes the note before it half as long again. The note after it keeps
// the length of its own spelling.
const parseKuden = (kuden: string, offset: number): KudenEvent[] => {
  const events: KudenEvent[] = []

  // Spaces may be anywhere, even inside a syllable. places has the position in
  // the kuden of each character that is left.
  let text = ''
  const places: number[] = []
  for (let i = 0; i < kuden.length; i++) {
    if (kuden[i] === ' ') continue
    const lower = kuden[i].toLowerCase()
    text += lower
    for (let j = 0; j < lower.length; j++) places.push(offset + i)
  }

  let position = 0
  for (const part of text.split(tokenRegex)) {
    const token = part.trim()
    const previous = events[events.length - 1]
    const start = position
    position += part.length

    if (token === '.' && previous) {
      previous.beats *= 1.5
      previous.to = places[start + part.indexOf('.')] + 1
    } else if (dictionary.hasOwnProperty(token)) {
      events.push({ ...dictionary[token], from: places[start], to: places[position - 1] + 1 })
    }
  }
  return events
}

// What one part plays, from its name in the kuden to the next name.
export interface Passage {
  part: Part
  events: KudenEvent[]
  // Where its text is in the kuden, without the name.
  from: number
  to: number
}

export interface Section {
  name: string
  // In the order of the kuden. A part may have more than one.
  passages: Passage[]
  // Where its text ends in the kuden.
  to: number
}

// A line that starts with a name in brackets, such as [Intro], begins a section.
// Until the bracket is closed, the whole line is the name, so that a name being
// typed is not read as kuden.
const SECTION = /^[ \t]*\[([^\]\n]*)(?:\]|$)/gm

// A line that starts with the name of a taiko and a colon, such as "shime:", is
// for that taiko, and so are the lines after it, up to the next name or section.
// Anything between them is a name of its own, so "okedo Ana:" and "okedo Rui:"
// are two okedos.
// Only names on the list count, so that no other text changes its meaning.
const spellingsOf = ({ name, aliases = [] }: Taiko) => [name.toLowerCase(), ...aliases]
const TAIKO = new RegExp(`^[ \\t]*(${TAIKOS.flatMap(spellingsOf).join('|')})(?:(?=[ \\t\\d])([^\\n:：\\[\\]]*))?[:：]`, 'gim')

export const hasSections = (kuden: string): boolean => kuden.search(SECTION) !== -1

// The name may also come right after the brackets of a section.
const findNames = (kuden: string): RegExpExecArray[] =>
  splitSections(kuden).flatMap(({ from, to }) => [...kuden.slice(from, to).matchAll(TAIKO)])

export const hasTaikoNames = (kuden: string): boolean => findNames(kuden).length > 0

export const hasPlayers = (kuden: string): boolean => findNames(kuden).some(([, , player]) => player?.trim())

// Where the kuden of each section is, without its name.
const splitSections = (kuden: string): { name: string; from: number; to: number }[] => {
  const starts = [...kuden.matchAll(SECTION)]
  return [
    { name: '', from: 0, to: starts[0]?.index ?? kuden.length },
    ...starts.map((match, i) => ({
      name: match[1],
      from: match.index + match[0].length,
      to: starts[i + 1]?.index ?? kuden.length,
    })),
  ]
}

// Where the section at a position of the kuden ends.
export const sectionEnd = (kuden: string, position: number): number =>
  [...kuden.matchAll(SECTION)].find(({ index }) => index > position)?.index ?? kuden.length

const parsePassages = (kuden: string, from: number, to: number): Passage[] => {
  const text = kuden.slice(from, to)
  const starts = [...text.matchAll(TAIKO)]
  const passageUntil = (part: Part, start: number, next: number): Passage => {
    const end = starts[next]?.index ?? text.length
    return { part, events: parseKuden(text.slice(start, end), from + start), from: from + start, to: from + end }
  }

  return [
    passageUntil(MAIN_PART, 0, 0),
    ...starts.map((match, i) => passageUntil(
      {
        taiko: TAIKOS.find((taiko) => spellingsOf(taiko).includes(match[1].toLowerCase()))!,
        player: (match[2] ?? '').trim().replace(/\s+/g, ' '),
      },
      match.index + match[0].length,
      i + 1
    )),
  ]
}

export const parseSections = (kuden: string): Section[] =>
  splitSections(kuden).map(({ name, from, to }) => ({ name, passages: parsePassages(kuden, from, to), to }))

// The sections as the score shows them: one with no name goes on from the one
// before it.
export const drawnSections = (kuden: string): Section[] => {
  const sections: Section[] = []
  for (const { name, passages, to } of parseSections(kuden)) {
    const last = sections.at(-1)
    if (name.trim() || !last) {
      sections.push({ name, passages: [...passages], to })
      continue
    }
    // The name of an empty section is not for what follows it.
    if (last.passages.every(({ events }) => events.length === 0)) last.name = ''
    last.passages.push(...passages)
    last.to = to
  }
  return sections
}

// Those that play something, in the order of the kuden.
export const partsIn = (sections: Section[]): Part[] =>
  uniqueParts(sections.flatMap(({ passages }) => passages.filter(({ events }) => events.length > 0).map(({ part }) => part)))

export const eventsOf = (passages: Passage[], part: Part): KudenEvent[] =>
  passages.filter((passage) => isSamePart(passage.part, part)).flatMap(({ events }) => events)

// Splits a length into values that a single note head can show, plain or
// dotted, longest first. For example, 1.25 beats becomes 1 + 0.25.
const splitIntoNoteValues = (beats: number): number[] => {
  const values: number[] = []
  let base = beatsPerMeasure
  let remaining = beats

  while (remaining > 0) {
    if (remaining >= base) {
      const value = remaining >= base * 1.5 ? base * 1.5 : base
      values.push(value)
      remaining -= value
    }
    base /= 2
  }
  return values
}

// abcjs draws the same cross for every length. As with round heads, a half note
// or longer needs a hollow one, which abcjs has only in its rhythm style.
const withHead = (symbol: string, beats: number): string =>
  beats >= 2 ? symbol.replace('style=x', 'style=rhythm') : symbol

const formatLength = (beats: number): string => {
  if (beats === 1) return ''
  if (beats === 0.5) return '/'
  if (beats === 0.25) return '//'

  let numerator = beats
  let denominator = 1
  while (numerator % 1 !== 0) {
    numerator *= 2
    denominator *= 2
  }
  return denominator === 1 ? `${numerator}` : `${numerator}/${denominator}`
}

// '%' starts a comment in abc and would cut the text, so use the full-width sign.
// A line break would let the rest of the text be read as abc of its own.
const toAbcText = (text: string): string =>
  text.replace(/[\x00-\x1f\x7f\u2028\u2029]+/g, ' ').trim().replace(/%/g, '％')

const MAX_PLAYER_LENGTH = 12

// The name on the score, inside quotes. The player goes below the taiko, and is
// cut when long, to leave room for the notes on a phone.
const scoreName = ({ taiko, player }: Part): string => {
  const letters = [...toAbcText(player).replace(/"/g, '”').replace(/\\/g, '＼')]
  const short = letters.length > MAX_PLAYER_LENGTH ? `${letters.slice(0, MAX_PLAYER_LENGTH - 1).join('')}…` : letters.join('')
  return short ? `${taiko.name}\\n${short}` : taiko.name
}

// parts is empty in a song that names no taiko.
const buildHeader = (title: string, tempo: number | undefined, numbered: boolean, parts: Part[]): string => {
  const safeTitle = toAbcText(title)
  const titleField = safeTitle ? `T: ${safeTitle}\n` : ''
  const tempoField = tempo ? `Q: 1/4=${tempo}\n` : ''
  // staffnonote hides the taikos that are silent. Only translateKuden decides
  // which ones, with SHOWN.
  const voices = parts
    .map(scoreName)
    .map((name, i) => `V:${i + 1} name="${name}" snm="${name}" stem=up\n`)
    .join('')
  const voicesField = voices && `%%staffnonote 0\n${voices}`
  return `X:1\n${titleField}M: 4/4\nL: 1/4\n${tempoField}${numbered ? '%%measurenb 0\n' : ''}${voicesField}K: stafflines=1\n`
}

export interface Translation {
  abc: string
  notes: NotePlace[]
}

interface Layout {
  measuresPerLine?: number
  // The number of the first measure at the start of each line.
  numbered?: boolean
}

// An empty chord name draws nothing, but keeps a line that has only rests.
const SHOWN = '""'

// Part of a note, by its place in a line.
interface Piece {
  line: number
  start: number
  end: number
}

interface WrittenEvents {
  lines: string[]
  measures: number
  notes: { from: number; to: number; pieces: Piece[] }[]
}

// Writes what one taiko plays in one section. It starts on the first beat of a
// line.
const writeEvents = (events: KudenEvent[], measuresPerLine: number, fillMeasure: boolean): WrittenEvents => {
  const lines = ['']
  const notes: WrittenEvents['notes'] = []
  let beatsInMeasure = 0
  let measures = 0

  const write = ({ symbol, beats }: Sound): Piece[] => {
    const pieces: Piece[] = []
    let remaining = beats

    // A note that does not fit in the measure continues after the bar line,
    // tied, so that it is still a single hit. Rests need no tie.
    while (remaining > 0) {
      const beatsToWrite = Math.min(remaining, beatsPerMeasure - beatsInMeasure)
      remaining -= beatsToWrite
      beatsInMeasure += beatsToWrite

      const tie = symbol === REST ? '' : '-'
      let abc = splitIntoNoteValues(beatsToWrite)
        .map((value) => withHead(symbol, value) + formatLength(value))
        .join(tie)
      if (remaining > 0) abc += tie

      const line = lines.length - 1
      const start = lines[line].length
      pieces.push({ line, start, end: start + abc.length })
      lines[line] += abc
      if (beatsInMeasure === beatsPerMeasure) {
        lines[line] += '|'
        beatsInMeasure = 0
        measures += 1
        if (measures % measuresPerLine === 0) lines.push('')
      }
    }
    return pieces
  }

  for (const event of events) notes.push({ from: event.from, to: event.to, pieces: write(event) })
  if (fillMeasure && beatsInMeasure > 0) write({ symbol: REST, beats: beatsPerMeasure - beatsInMeasure })
  return { lines, measures, notes }
}

export function translateKuden(
  kuden: string,
  title = '',
  tempo?: number,
  { measuresPerLine = MEASURES_PER_LINE, numbered = false }: Layout = {}
): Translation {
  const sections = drawnSections(kuden)

  // In the order in which they first play, with the ones of the same taiko
  // together.
  const playing = partsIn(sections)
  const together = [...new Set(playing.map(({ taiko }) => taiko))].flatMap((taiko) =>
    playing.filter((part) => part.taiko === taiko)
  )
  const isNamed = hasTaikoNames(kuden)
  const players = isNamed ? together : [MAIN_PART]

  let abc = buildHeader(title, tempo, numbered, isNamed ? players : [])
  const notes: NotePlace[] = []

  sections.forEach(({ name, passages }, i) => {
    // A section starts on the first beat of a new line, so a missing beat in one
    // section does not move the bar lines of the next. Taikos that play together
    // also end together.
    const isLast = i === sections.length - 1
    const parts = players.map((player) => writeEvents(eventsOf(passages, player), measuresPerLine, !isLast || players.length > 1))
    if (parts.every((part) => part.notes.length === 0)) return
    if (name.trim()) abc += `P:${toAbcText(name)}\n`

    const measures = Math.max(...parts.map((part) => part.measures))
    for (const part of parts) {
      while (part.measures < measures) {
        part.lines[part.lines.length - 1] += `${REST}${beatsPerMeasure}|`
        part.measures += 1
        if (part.measures % measuresPerLine === 0) part.lines.push('')
      }
    }

    const lineCount = parts[0].lines.length
    // Where each line of each taiko is in the abc.
    const places = parts.map((): { start: number; shift: number }[] => [])
    for (let line = 0; line < lineCount; line++) {
      parts.forEach((part, voice) => {
        const text = part.lines[line]
        if (isNamed && text) abc += `[V:${voice + 1}]`
        // The first taiko always stays, because it carries the name of the
        // section and the measure number. The others leave the sections in which
        // they do not play.
        const isShown = voice === 0 || part.notes.length > 0
        const shown = isNamed && text && isShown && !/[cA]/.test(text) ? SHOWN : ''
        places[voice].push({ start: abc.length, shift: shown.length })
        abc += shown + text
        const isEnd = isLast && line === lineCount - 1 && voice === parts.length - 1
        if (text && !isEnd) abc += '\n'
      })
    }

    parts.forEach((part, voice) => {
      const placeOf = ({ line, start, end }: Piece) => {
        const place = places[voice][line]
        return {
          // To abcjs, the mark of a shown line belongs to its first rest.
          abcFrom: place.start + (start > 0 ? place.shift : 0) + start,
          abcTo: place.start + place.shift + end,
        }
      }
      for (const { from, to, pieces } of part.notes) notes.push({ from, to, written: pieces.map(placeOf) })
    })
  })
  return { abc, notes: notes.sort((a, b) => a.from - b.from) }
}

export default function kudenToAbc(kuden: string, title = '', tempo?: number): string {
  return translateKuden(kuden, title, tempo).abc
}
