import { drawnSections, eventsOf, partsIn, translateKuden } from '../hooks/kudenToAbc'
import { addSection, arrange, cleanName, replaceMeasures } from './arrangement'
import { EXAMPLE_SONG } from './exampleSong'
import { MAIN_PART, TAIKOS, isSamePart, partName, type Part } from './taikos'

const [okedo, shime, oodaiko] = TAIKOS.map((taiko): Part => ({ taiko, player: '' }))
const ana: Part = { ...okedo, player: 'Ana' }

describe('arrange', () => {
  it('says when each taiko plays, section by section', () => {
    const { sections, measures, notes } = arrange('don kon\n[A]\ncan m ran\nshime: do ko don m m don')
    expect(sections).toEqual([
      { name: '', start: 0, measures: 1 },
      { name: 'A', start: 1, measures: 2 },
    ])
    expect(measures).toBe(3)
    expect(notes.map(({ beat, stroke, part }) => `${beat} ${stroke} ${partName(part)}`)).toEqual([
      '0 don Okedo', '1 kon Okedo', '4 can Okedo', '4 don Shime', '4.5 kon Shime', '5 don Shime', '6 ran Okedo', '8 don Shime',
    ])
  })

  it('has the same measures as the score', () => {
    const { abc } = translateKuden(EXAMPLE_SONG.kuden)
    const first = abc.split('\n').filter((line) => line.startsWith('[V:1]')).join('')
    expect(arrange(EXAMPLE_SONG.kuden).measures).toBe(first.match(/\|/g)!.length)
  })
})

describe('replaceMeasures', () => {
  const put = (kuden: string, part: Part, from: number, to: number, take: string, section = 0) =>
    replaceMeasures(kuden, { section, part, from, to }, take)

  it.each<[string, string, Part, number, number, string, string]>([
    ['starts an empty song', '', okedo, 0, 1, 'don m m m', 'don m m m'],
    ['starts an empty song with another taiko', '', shime, 0, 1, 'don m m m', 'shime: don m m m'],
    ['changes one measure', 'x4 x4 don kon don kon\nx4', okedo, 1, 2, 'can can can can', 'x4 can can can can don kon don kon\nx4'],
    ['adds after the end', 'don don', okedo, 1, 2, 'kon m m m', 'don don m m\nkon m m m'],
    ['waits until its measure', 'don', okedo, 3, 4, 'kon m m m', 'don m m m x4 x4\nkon m m m'],
    ['adds a taiko', 'don don don don', shime, 0, 1, 'kon m m m', 'don don don don\nshime: kon m m m'],
    ['adds a taiko that waits', 'x4 x4', shime, 1, 2, 'kon m m m', 'x4 x4\nshime: x4 kon m m m'],
    ['adds another of the same', 'okedo: x4', ana, 0, 1, 'kon m m m', 'okedo: x4\nokedo Ana: kon m m m'],
    ['adds the okedo after the others', 'shime: x4', okedo, 0, 1, 'kon m m m', 'shime: x4\nokedo: kon m m m'],
    ['keeps the hit of a note that comes from before', 'don don don donn m m m', okedo, 1, 2, 'kon m m m', 'don don don don kon m m m'],
    ['silences a note that goes past the end', 'don don don donn don don don', okedo, 0, 1, 'kon m m m', 'kon m m m m don don don'],
    ['writes a short piece of a note', 'd/2 don don don donn m m m', okedo, 0, 1, 'kon m m m', 'kon m m m s. su s m m m'],
  ])('%s', (_, kuden, part, from, to, take, expected) => {
    expect(put(kuden, part, from, to, take)).toBe(expected)
  })

  it('goes to its section and leaves the next ones in place', () => {
    const kuden = '[A]\ndon don don don\n\n[B]\n\n[C]\nkon'
    expect(put(kuden, okedo, 0, 1, 'can m m m', 2)).toBe('[A]\ndon don don don\n\n[B]\ncan m m m\n\n[C]\nkon')
    expect(put(kuden, shime, 0, 1, 'can m m m', 1)).toBe('[A]\ndon don don don\nshime: can m m m\n\n[B]\n\n[C]\nkon')
  })

  it('changes a taiko that is written in several places', () => {
    const kuden = 'okedo: don don\nshime: x4\nokedo: kon kon kon kon kon kon'
    expect(put(kuden, okedo, 0, 1, 'can m m m')).toBe('okedo: can m m m\nshime: x4\nokedo:  kon kon kon kon')
  })

  it('keeps words apart when they could join', () => {
    const result = put('don don don m /2 kon', okedo, 0, 1, 'don don don su s d')
    expect(result).toBe('\ndon don don su s d\n /2 kon')
  })

  it('says when there is no way to write it', () => {
    expect(put('d/4 don don don donn', okedo, 0, 1, 'don m m m')).toBeNull()
  })

  // Whatever the song, only the chosen measures of the chosen taiko change.
  it('changes nothing else in random songs', () => {
    let seed = 7
    const random = (n: number) => (seed = (seed * 48271) % 2147483647) % n
    const words = ['donnn', 'konn.', 'don', 'ko', 'ca.', 'r', 'd', 'k', 'd/2', 'm', 'su', 's', 'x3', '\n', 'don', 'kon', '?', '\n[A]\n', '\n[]', '\nshime: ', '\nokedo: ', '\nokedo Ana: ']
    const parts = [okedo, shime, oodaiko, ana]
    const read = (kuden: string, section: number, part: Part) => eventsOf(drawnSections(kuden)[section].passages, part).map(({ symbol, beats }) => symbol + beats).join(' ')
    const sound = (kuden: string) => arrange(kuden)

    let written = 0
    for (let i = 0; i < 3000; i++) {
      const kuden = Array.from({ length: random(40) }, () => words[random(words.length)]).join(random(4) ? ' ' : '')
      const before = sound(kuden)
      const section = random(before.sections.length)
      const from = random(before.sections[section].measures + 2)
      const to = from + 1 + random(3)
      const part = parts[random(parts.length)]
      const take = Array(to - from).fill(['can m su ra can', 'm m m m', 'd k d k don don don'][random(3)]).join(' ')
      const result = replaceMeasures(kuden, { section, part, from, to }, take)
      if (result === null) continue
      written++

      const after = sound(result)
      expect(after.sections.map(({ name }) => name)).toEqual(before.sections.map(({ name }) => name))
      before.sections.forEach((_, each) => {
        for (const other of parts) {
          if (each === section && other === part) continue
          expect(read(result, each, other)).toBe(read(kuden, each, other))
        }
      })
      const outside = ({ sections, notes }: ReturnType<typeof arrange>) => {
        const start = sections[section].start * 4
        const end = start + sections[section].measures * 4
        return notes
          .filter((note) => isSamePart(note.part, part) && note.beat >= start && note.beat < end)
          .map(({ beat, stroke }) => ({ beat: beat - start, stroke }))
          .filter(({ beat }) => beat < from * 4 || beat >= to * 4)
      }
      expect(outside(after)).toEqual(outside(before))
      expect(partsIn(drawnSections(result)).length).toBeGreaterThanOrEqual(partsIn(drawnSections(kuden)).length - 1)
    }
    expect(written).toBeGreaterThan(2700)
  })
})

it('adds a section at the end, with a name the kuden can hold', () => {
  expect(addSection('', 'A')).toBe('[A]\n')
  expect(addSection('don\n\n', 'A')).toBe('don\n\n[A]\n')
  expect(cleanName(' a[b]: \n c ')).toBe('a b c')
  expect(replaceMeasures(addSection('don', 'A'), { section: 1, part: MAIN_PART, from: 0, to: 1 }, 'kon m m m')).toBe('don\n\n[A]\nkon m m m\n')
})
