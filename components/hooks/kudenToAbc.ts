const beatsPerMeasure = 4
const MEASURES_PER_LINE = 4

interface Sound {
  symbol: string
  beats: number
}

// Where the text of a hit or rest is, from its first character to just after
// its last.
interface KudenEvent extends Sound {
  from: number
  to: number
}

// Ties a hit or rest in the kuden to what was written for it in the abc.
export interface NotePlace {
  from: number
  to: number
  abcFrom: number
  abcTo: number
}

const REST = 'z'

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

interface Section {
  name: string
  events: KudenEvent[]
}

// A line that starts with a name in brackets, such as [Intro], begins a section.
// Until the bracket is closed, the whole line is the name, so that a name being
// typed is not read as kuden.
const SECTION = /^[ \t]*\[([^\]\n]*)(?:\]|$)/gm

export const hasSections = (kuden: string): boolean => kuden.search(SECTION) !== -1

export const parseSections = (kuden: string): Section[] => {
  const starts = [...kuden.matchAll(SECTION)]
  const textUntil = (from: number, next: number) =>
    parseKuden(kuden.slice(from, starts[next]?.index ?? kuden.length), from)

  return [
    { name: '', events: textUntil(0, 0) },
    ...starts.map((match, i) => ({
      name: match[1],
      events: textUntil(match.index + match[0].length, i + 1),
    })),
  ]
}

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

const buildHeader = (title: string, tempo: number | undefined, numbered: boolean): string => {
  const safeTitle = toAbcText(title)
  const titleField = safeTitle ? `T: ${safeTitle}\n` : ''
  const tempoField = tempo ? `Q: 1/4=${tempo}\n` : ''
  return `X:1\n${titleField}M: 4/4\nL: 1/4\n${tempoField}${numbered ? '%%measurenb 0\n' : ''}K: stafflines=1\n`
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

export function translateKuden(
  kuden: string,
  title = '',
  tempo?: number,
  { measuresPerLine = MEASURES_PER_LINE, numbered = false }: Layout = {}
): Translation {
  let abc = buildHeader(title, tempo, numbered)
  const notes: NotePlace[] = []
  let beatsInMeasure = 0
  let measuresInLine = 0

  const write = ({ symbol, beats }: Sound) => {
    let remaining = beats

    // A note that does not fit in the measure continues after the bar line,
    // tied, so that it is still a single hit. Rests need no tie.
    while (remaining > 0) {
      const beatsToWrite = Math.min(remaining, beatsPerMeasure - beatsInMeasure)
      remaining -= beatsToWrite
      beatsInMeasure += beatsToWrite

      const tie = symbol === REST ? '' : '-'
      abc += splitIntoNoteValues(beatsToWrite)
        .map((value) => withHead(symbol, value) + formatLength(value))
        .join(tie)
      if (remaining > 0) abc += tie

      if (beatsInMeasure === beatsPerMeasure) {
        abc += '|'
        beatsInMeasure = 0
        measuresInLine += 1
      }
      if (measuresInLine === measuresPerLine) {
        abc += '\n'
        measuresInLine = 0
      }
    }
  }

  for (const { name, events } of parseSections(kuden)) {
    if (name.trim()) {
      // A section starts on the first beat of a new line, so a missing beat in
      // one section does not move the bar lines of the next.
      if (beatsInMeasure > 0) write({ symbol: REST, beats: beatsPerMeasure - beatsInMeasure })
      if (measuresInLine > 0) abc += '\n'
      measuresInLine = 0
      if (events.length > 0) abc += `P:${toAbcText(name)}\n`
    }
    for (const event of events) {
      const abcFrom = abc.length
      write(event)
      notes.push({ from: event.from, to: event.to, abcFrom, abcTo: abc.length })
    }
  }
  return { abc, notes }
}

export default function kudenToAbc(kuden: string, title = '', tempo?: number): string {
  return translateKuden(kuden, title, tempo).abc
}
