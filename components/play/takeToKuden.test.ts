import kudenToAbc from '../hooks/kudenToAbc'
import takeToKuden, { type Hit, type StepsPerBeat, type Stroke } from './takeToKuden'
import { strokeAt } from './strokes'

const BPM = 100
const BEAT = 600

// Beats, not milliseconds, with an optional error in milliseconds.
const at = (beat: number, stroke: Stroke = 'don', error = 0): Hit => ({
  stroke,
  time: beat * BEAT + error,
})
const play = (hits: Hit[], stepsPerBeat: StepsPerBeat = 4) =>
  takeToKuden(hits, { bpm: BPM, stepsPerBeat })
const kudenOf = (hits: Hit[], stepsPerBeat?: StepsPerBeat) => play(hits, stepsPerBeat).kuden

describe('takeToKuden', () => {
  it('writes the four strokes with the spellings the app reads', () => {
    const kuden = kudenOf([at(0, 'don'), at(1, 'kon'), at(2, 'can'), at(3, 'ran')])
    expect(kuden).toBe('don kon can ran')
    expect(kudenToAbc(kuden)).toContain('cA!style=x!c!style=x!A|')
  })

  it('gives each hit the time until the next one, up to a beat', () => {
    expect(
      kudenOf([at(0), at(0.5, 'kon'), at(1), at(1.25, 'kon'), at(1.5), at(1.75, 'kon'), at(2), at(2.75, 'kon'), at(3)])
    ).toBe('do ko d k d k do. k don')
  })

  it('fills longer silences with rests that keep the beats apart', () => {
    expect(kudenOf([at(0), at(2), at(3.5)])).toBe('don m don su do')
    expect(kudenOf([at(0), at(1.25), at(3.75)])).toBe('don s do. m su s d')
  })

  it('ends a hit at the bar line instead of tying it', () => {
    expect(kudenOf([at(0), at(1), at(2), at(3), at(3.5, 'kon'), at(4.5)])).toBe(
      'don don don do ko  su do m m m'
    )
  })

  it('leaves out empty measures before the first hit but keeps its place', () => {
    expect(kudenOf([at(9), at(10)])).toBe('m don don m')
  })

  it('fills the measures it was asked for and leaves out what comes after', () => {
    const take = (options: object, ...beats: number[]) =>
      takeToKuden(beats.map((beat) => ({ stroke: 'don', time: beat * 1000 })), { bpm: 60, stepsPerBeat: 2, ...options })
    expect(take({ measures: 3 }, 4, 12)).toMatchObject({ kuden: 'm m m m  don m m m  m m m m', measures: 3, written: 1, dropped: 0 })
    expect(take({ keepStart: true }, 4)).toMatchObject({ kuden: 'm m m m  don m m m', measures: 2 })
    expect(take({ measures: 1 }, 4)).toMatchObject({ kuden: '', written: 0 })
  })

  it('keeps empty measures in the middle', () => {
    expect(kudenOf([at(0), at(8)])).toBe('don m m m  m m m m  don m m m')
  })

  it('starts a new line after four measures', () => {
    const kuden = kudenOf(Array.from({ length: 20 }, (_, i) => at(i)))
    expect(kuden.split('\n')).toEqual([Array(4).fill('don don don don').join('  '), 'don don don don'])
  })

  describe('with early and late hits', () => {
    const rhythm = [0, 0.5, 1, 1.5, 1.75, 2, 2.75, 3, 3.5]
    const strokes: Stroke[] = ['don', 'kon', 'don', 'kon', 'don', 'can', 'ran', 'don', 'kon']
    const errors = [-20, 25, 10, -30, 28, -25, 30, -15, 20]
    const expected = 'do ko do k d ca. r do ko'

    it('writes the same kuden as when played exactly', () => {
      expect(kudenOf(rhythm.map((beat, i) => at(beat, strokes[i])))).toBe(expected)
      expect(kudenOf(rhythm.map((beat, i) => at(beat, strokes[i], errors[i])))).toBe(expected)
    })

    // A sixteenth is 150 ms here, so 90 ms alone would round to the next one.
    it.each([-60, 60, 90])('takes out a delay of %d ms shared by all hits', (delay) => {
      const result = play(rhythm.map((beat, i) => at(beat, strokes[i], delay + errors[i] / 3)))
      expect(result.kuden).toBe(expected)
      expect(result.doubtful).toBe(0)
    })

    it('keeps both of two fast hits that lean towards the same place', () => {
      const lean = [0, 0, 0, 0, 80, 0, 0, 0]
      const hits = lean.map((error, i) => at(i / 4, i % 2 ? 'kon' : 'don', error))
      expect(play(hits)).toMatchObject({ kuden: 'd k d k d k d k m m', written: 8, dropped: 0 })
    })

    it('counts the hits that could belong to two places', () => {
      const hits = Array.from({ length: 12 }, (_, i) => at(i, 'don', i === 5 ? 65 : 0))
      expect(play(hits).doubtful).toBe(1)
    })
  })

  it('leaves out one of two hits played together and says so', () => {
    expect(play([at(0), at(0, 'kon', 8), at(1), at(2), at(3)])).toEqual({
      kuden: 'don don don don',
      measures: 1,
      written: 4,
      dropped: 1,
      doubtful: 0,
    })
  })

  it('rounds to eighths when asked', () => {
    expect(kudenOf([at(0), at(1), at(1.5, 'kon', 60), at(2, 'don', -60), at(3)], 2)).toBe('don do ko don don')
  })

  it('ignores the count-in, but not a first beat played early', () => {
    expect(play([at(-2), at(-1), at(0, 'kon', -40), at(1, 'don', -30)])).toMatchObject({
      kuden: 'kon don m m',
      written: 2,
      dropped: 0,
    })
    expect(play([at(-2)])).toMatchObject({ kuden: '', written: 0 })
    expect(play([])).toMatchObject({ kuden: '', written: 0 })
  })

  it('handles a long take quickly', () => {
    const hits = Array.from({ length: 5000 }, (_, i) => at(i / 4, 'don', (i * 37) % 50))
    const start = Date.now()
    expect(play(hits).written).toBe(5000)
    expect(Date.now() - start).toBeLessThan(2000)
  })
})


describe('strokeAt', () => {
  it.each([
    [10, 0, 'don'],
    [-10, 40, 'kon'],
    [80, 0, 'can'],
    [-80, 0, 'ran'],
    [5, 90, 'can'],
    [-150, 20, 'ran'],
  ] as const)('%d, %d is %s', (x, y, stroke) => {
    expect(strokeAt(x, y, 100)).toBe(stroke)
  })
})
