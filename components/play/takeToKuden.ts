// Turns the hits of a take into kuden. No screen, sound or clock here: only
// times in, text out.

// Each stroke is named by its longest spelling here, a quarter note. The app
// reads "can", not "kan".
export type Stroke = 'don' | 'kon' | 'can' | 'ran'

export interface Hit {
  stroke: Stroke
  // Milliseconds after the first beat of the first measure. Slightly negative
  // when the player comes in early.
  time: number
}

// How many places each beat has for a hit: 2 for eighths, 4 for sixteenths.
export type StepsPerBeat = 2 | 4

export interface TakeOptions {
  bpm: number
  stepsPerBeat: StepsPerBeat
  // The measures that the take fills, also where nothing was played. Without it,
  // the take ends with the measure of its last hit.
  measures?: number
  // Keeps the empty measures before the first hit.
  keepStart?: boolean
}

export interface TakeResult {
  kuden: string
  // How many measures the kuden has.
  measures: number
  // Hits in the kuden.
  written: number
  // Hits too close to another one to get a place of their own, such as both
  // hands at once, which kuden cannot show.
  dropped: number
  // Written hits that fell nearly halfway between two places.
  doubtful: number
}

interface PlacedHit {
  stroke: Stroke
  step: number
}

export const BEATS_PER_MEASURE = 4
const MEASURES_PER_LINE = 4

// Both in steps. Moving a hit further than the square root of DROP_COST is
// worse than leaving it out.
const DROP_COST = 0.4
const DOUBTFUL_DISTANCE = 0.35
const MAX_LATENESS = 0.75

// How late, in steps, the hits are as a group. Sound and touch delays, and the
// habit of playing a little ahead of the click, move every hit by about the
// same amount, and that is not part of the rhythm.
const commonOffset = (positions: number[], stepsPerBeat: StepsPerBeat): number => {
  let x = 0
  let y = 0
  for (const position of positions) {
    x += Math.cos(2 * Math.PI * position)
    y += Math.sin(2 * Math.PI * position)
  }
  const offset = Math.atan2(y, x) / (2 * Math.PI)

  // Clearly early for one step can also be very late for the step before. Late
  // is likely, since devices only add delay, so take the reading that puts more
  // hits on the beat.
  const late = offset + 1
  if (late > MAX_LATENESS) return offset
  const hitsOnBeat = (shift: number) =>
    positions.filter((position) => Math.round(position - shift) % stepsPerBeat === 0).length
  return hitsOnBeat(late) > hitsOnBeat(offset) ? late : offset
}

interface Path {
  cost: number
  lastStep: number
  // The choice for the latest hit, linked to the choices before it.
  step: number | null
  previous?: Path
}

// Gives each hit the step before or after it, never two hits on one step, so
// that the total distance is the smallest. Rounding each hit alone would lose
// one of two fast hits whenever they lean towards the same step.
const chooseSteps = (positions: number[]): (number | null)[] => {
  let paths: Path[] = [{ cost: 0, lastStep: -1, step: null }]

  for (const position of positions) {
    const before = Math.floor(position)
    // The cheapest path for each last step. Steps too early to matter to the
    // hits that follow count as one, which keeps this list very short.
    const best = new Map<number, Path>()

    for (const previous of paths) {
      const consider = (step: number | null, extra: number) => {
        const cost = previous.cost + extra
        const lastStep = Math.max(step ?? previous.lastStep, before - 1)
        const known = best.get(lastStep)
        if (!known || cost < known.cost) best.set(lastStep, { cost, lastStep, step, previous })
      }
      consider(null, DROP_COST)
      for (const step of [before, before + 1]) {
        if (step >= 0 && step > previous.lastStep) consider(step, (position - step) ** 2)
      }
    }
    paths = [...best.values()]
  }

  const steps: (number | null)[] = []
  let path = paths.reduce((a, b) => (b.cost < a.cost ? b : a))
  while (path.previous) {
    steps.push(path.step)
    path = path.previous
  }
  return steps.reverse()
}

const restLengths: [number, string][] = [
  [1, 'm'],
  [0.5, 'su'],
  [0.25, 's'],
]

const noteLengths: [number, (stroke: Stroke) => string][] = [
  [1, (stroke) => stroke],
  [0.75, (stroke) => `${stroke.slice(0, 2)}.`],
  [0.5, (stroke) => stroke.slice(0, 2)],
  [0.25, (stroke) => stroke.slice(0, 1)],
]

// Rests that fill a gap, each starting on a multiple of its own length, so that
// every beat stays easy to see.
export const restsBetween = (from: number, to: number): string[] => {
  const words: string[] = []
  while (from < to) {
    const rest = restLengths.find(([length]) => from % length === 0 && from + length <= to)
    if (!rest) break
    words.push(rest[1])
    from += rest[0]
  }
  return words
}

// A drum does not hold its sound, so a hit lasts until the next one but never
// longer than a beat or past the bar line. The remaining silence is a rest.
const writeKuden = (hits: PlacedHit[], { stepsPerBeat, measures: fixed, keepStart }: TakeOptions) => {
  const beats = hits.map(({ step }) => step / stepsPerBeat)
  const measureOf = (beat: number) => Math.floor(beat / BEATS_PER_MEASURE)
  const firstMeasure = fixed || keepStart ? 0 : measureOf(beats[0])
  const lastMeasure = fixed ? fixed - 1 : measureOf(beats[beats.length - 1])
  const measures: string[] = []

  for (let measure = firstMeasure; measure <= lastMeasure; measure++) {
    const end = (measure + 1) * BEATS_PER_MEASURE
    let cursor = measure * BEATS_PER_MEASURE
    const words: string[] = []

    hits.forEach(({ stroke }, i) => {
      const beat = beats[i]
      if (measureOf(beat) !== measure) return
      words.push(...restsBetween(cursor, beat))

      // Before a longer silence, or at the end, a hit ends with its beat.
      const isFollowed = beats[i + 1] - beat <= 1
      const next = isFollowed ? beats[i + 1] : Math.floor(beat) + 1
      const room = Math.min(next, end) - beat
      const [length, spell] = noteLengths.find(([length]) => length <= room)!
      words.push(spell(stroke))
      cursor = beat + length
    })
    words.push(...restsBetween(cursor, end))
    measures.push(words.join(' '))
  }

  // One line of text for each line of the score.
  const lines: string[] = []
  for (let i = 0; i < measures.length; i += MEASURES_PER_LINE) {
    lines.push(measures.slice(i, i + MEASURES_PER_LINE).join('  '))
  }
  return { kuden: lines.join('\n'), measures: measures.length }
}

export default function takeToKuden(hits: Hit[], options: TakeOptions): TakeResult {
  const { bpm, stepsPerBeat, measures } = options
  const stepLength = 60000 / bpm / stepsPerBeat
  const played = hits
    .map(({ stroke, time }) => ({ stroke, position: time / stepLength }))
    // Anything earlier belongs to the count-in.
    .filter(({ position }) => position >= -0.5)
    .sort((a, b) => a.position - b.position)

  const offset = commonOffset(
    played.map(({ position }) => position),
    stepsPerBeat
  )
  const positions = played.map(({ position }) => position - offset)
  const steps = chooseSteps(positions)

  const placed: PlacedHit[] = []
  let doubtful = 0
  steps.forEach((step, i) => {
    // The end of the take came first.
    if (step === null || (measures && step >= measures * BEATS_PER_MEASURE * stepsPerBeat)) return
    placed.push({ stroke: played[i].stroke, step })
    if (Math.abs(positions[i] - step) > DOUBTFUL_DISTANCE) doubtful += 1
  })

  return {
    ...(placed.length ? writeKuden(placed, options) : { kuden: '', measures: 0 }),
    written: placed.length,
    dropped: steps.filter((step) => step === null).length,
    doubtful,
  }
}
