import { parseOnly } from 'abcjs'
import kudenToAbc from './kudenToAbc'

const HEADER = 'X:1\nM: 4/4\nL: 1/4\nK: stafflines=1\n'

const translate = (kuden: string) => {
  const abc = kudenToAbc(kuden)
  expect(abc.startsWith(HEADER)).toBe(true)
  return abc.slice(HEADER.length)
}

// Total beats between bar lines, as read by abcjs. The last entry is what
// follows the last bar line.
const drawnBeatsPerMeasure = (kuden: string) => {
  const [tune] = parseOnly(kudenToAbc(kuden)) as any[]
  expect(tune.warnings).toBeUndefined()

  const measures = [0]
  for (const line of tune.lines) {
    for (const element of line.staff[0].voices[0]) {
      if (element.el_type === 'bar') measures.push(0)
      else measures[measures.length - 1] += element.duration * 4
    }
  }
  return measures
}

describe('kudenToAbc', () => {
  describe('phrases that stay inside the measure', () => {
    it.each([
      ['don don don don', 'cccc|'],
      ['do ko don d k d k don', 'c/A/cc//A//c//A//c|'],
      ['do don don don do', 'c/cccc/|'],
      ['su don do m ca ra', 'z/cc/z!style=x!c/!style=x!A/|'],
    ])('%s', (kuden, abc) => {
      expect(translate(kuden)).toBe(abc)
    })
  })

  describe('notes that cross a bar line', () => {
    it('splits and ties the note, keeping both bar lines', () => {
      expect(translate('do don don don don don don don do')).toBe(
        'c/cccc/-|c/cccc/|'
      )
    })

    it('keeps the style on both halves', () => {
      expect(translate('don don don do can')).toBe('cccc/!style=x!c/-|!style=x!c/')
    })

    it('ties note values when one note head cannot show the length', () => {
      // 1.5 beats starting a sixteenth before the bar line: 0.25 | 1 + 0.25
      expect(translate('don don don do d don.')).toBe('cccc/c//c//-|c-c//')
    })

    it('counts the bar when starting a new line', () => {
      expect(translate('x4 x4 x4 don don don do don')).toBe(
        'z4|z4|z4|cccc/c/-|\nc/'
      )
    })
  })

  describe('rests that cross a bar line', () => {
    it('splits the rest without a tie', () => {
      expect(translate('don don don x2 don')).toBe('cccz|zc')
    })

    it('splits a whole rest', () => {
      expect(translate('su x4 don')).toBe('z/z3z/|z/c')
    })
  })

  describe('dotted notes', () => {
    it('halves the note after the dot', () => {
      expect(translate('don.don don don')).toBe('c3/2c/cc|')
    })

    it('splits a dotted note at the bar line', () => {
      expect(translate('don don don don don don do don.don')).toBe(
        'cccc|ccc/c3/2|c/'
      )
    })

    it('ignores a dot with no note before it', () => {
      expect(translate('.don')).toBe('c')
    })
  })

  it.each([
    'do don don don don don don don do',
    'd don don don don don don don don',
    'do.ko don.kon do don. ca. ra x3 don d. k don su x4 don',
    'don.do don don don don',
  ])('fills every closed measure with four beats: %s', (kuden) => {
    const measures = drawnBeatsPerMeasure(kuden)
    const closed = measures.slice(0, -1)

    expect(closed.length).toBeGreaterThan(0)
    expect(closed).toEqual(closed.map(() => 4))
    expect(measures[measures.length - 1]).toBeLessThan(4)
  })

  describe('title', () => {
    const drawnTitle = (title: string) => {
      const [tune] = parseOnly(kudenToAbc('don', title)) as any[]
      expect(tune.warnings).toBeUndefined()
      return tune.metaText.title
    }

    it('reaches the score', () => {
      expect(drawnTitle(' Matsuri 祭り ')).toBe('Matsuri 祭り')
    })

    it('leaves the header unchanged when empty or blank', () => {
      expect(kudenToAbc('don', '')).toBe(HEADER + 'c')
      expect(kudenToAbc('don', '   ')).toBe(HEADER + 'c')
    })

    it('is not cut at a percent sign', () => {
      expect(drawnTitle('100% Taiko')).toBe('100％ Taiko')
    })
  })
})
