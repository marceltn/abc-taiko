const regexInitChar = /(don|kon|can|ran|do|ko|ca|ra|d|k|c|r|su|s|x[1-4]|x\/\/|x\/|x|m)/
const beatsPerMeasure = 4
const measuresTotalPerLine = 4

interface KudenEvent {
  symbol: string
  beats: number
}

const REST = 'z'

const dictionary: Record<string, KudenEvent> = {
  don: { symbol: 'c', beats: 1 },
  kon: { symbol: 'A', beats: 1 },
  can: { symbol: '!style=x!c', beats: 1 },
  ran: { symbol: '!style=x!A', beats: 1 },
  do: { symbol: 'c', beats: 0.5 },
  ko: { symbol: 'A', beats: 0.5 },
  ca: { symbol: '!style=x!c', beats: 0.5 },
  ra: { symbol: '!style=x!A', beats: 0.5 },
  d: { symbol: 'c', beats: 0.25 },
  k: { symbol: 'A', beats: 0.25 },
  c: { symbol: '!style=x!c', beats: 0.25 },
  r: { symbol: '!style=x!A', beats: 0.25 },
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

// A dot works like ">" in abc: it lengthens the note before it by half and
// halves the note after it. The lengths are resolved here, instead of leaving
// ">" to abcjs, so that the beat count matches what is drawn.
const parseKuden = (kuden: string): KudenEvent[] => {
  const events: KudenEvent[] = []
  let halveNext = false

  for (const part of kuden.replace(/ /g, '').toLowerCase().split(regexInitChar)) {
    const token = part.trim()
    const previous = events[events.length - 1]

    if (token === '.' && previous) {
      previous.beats *= 1.5
      halveNext = true
    } else if (dictionary.hasOwnProperty(token)) {
      const { symbol, beats } = dictionary[token]
      events.push({ symbol, beats: halveNext ? beats / 2 : beats })
      halveNext = false
    }
  }
  return events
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

const buildHeader = (title: string): string => {
  // '%' starts a comment in abc and would cut the title, so use the full-width sign
  const safeTitle = title.trim().replace(/%/g, '％')
  const titleField = safeTitle ? `T: ${safeTitle}\n` : ''
  return `X:1\n${titleField}M: 4/4\nL: 1/4\nK: stafflines=1\n`
}

export default function kudenToAbc(kuden: string, title = ''): string {
  let abc = buildHeader(title)
  let beatsInMeasure = 0
  let measuresInLine = 0

  for (const { symbol, beats } of parseKuden(kuden)) {
    let remaining = beats

    // A note that does not fit in the measure continues after the bar line,
    // tied, so that it is still a single hit. Rests need no tie.
    while (remaining > 0) {
      const beatsToWrite = Math.min(remaining, beatsPerMeasure - beatsInMeasure)
      remaining -= beatsToWrite
      beatsInMeasure += beatsToWrite

      const tie = symbol === REST ? '' : '-'
      abc += splitIntoNoteValues(beatsToWrite)
        .map((value) => symbol + formatLength(value))
        .join(tie)
      if (remaining > 0) abc += tie

      if (beatsInMeasure === beatsPerMeasure) {
        abc += '|'
        beatsInMeasure = 0
        measuresInLine += 1
      }
      if (measuresInLine === measuresTotalPerLine) {
        abc += '\n'
        measuresInLine = 0
      }
    }
  }
  return abc
}
