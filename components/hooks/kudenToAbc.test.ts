import { parseOnly } from 'abcjs'
import kudenToAbc, { translateKuden } from './kudenToAbc'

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
      else if (element.duration) measures[measures.length - 1] += element.duration * 4
    }
  }
  return measures
}

describe('kudenToAbc', () => {
  describe('the spelling sets the length', () => {
    const lengths: [string, string, number][] = [
      ['nnn', '4', 4],
      ['nn', '2', 2],
      ['n', '', 1],
      ['', '/', 0.5],
    ]
    const shortLengths: [string, string, number][] = [
      ['', '//', 0.25],
      ['/2', '1/8', 0.125],
      ['/4', '1/16', 0.0625],
    ]
    const rows = [
      ['do', 'c'],
      ['ko', 'A'],
      ['ca', '!style=x!c'],
      ['ra', '!style=x!A'],
    ].flatMap(([syllable, symbol]) => [
      ...lengths.map(([end, abc, beats]) => {
        const head = beats >= 2 ? symbol.replace('x', 'rhythm') : symbol
        return [syllable + end, head + abc, beats] as const
      }),
      ...shortLengths.map(([end, abc, beats]) => [syllable[0] + end, symbol + abc, beats] as const),
    ])

    it.each(rows)('%s', (kuden, abc, beats) => {
      const closed = beats === 4 ? '|' : ''
      expect(translate(kuden)).toBe(abc + closed)
      expect(translate(kuden.toUpperCase())).toBe(abc + closed)
      expect(drawnBeatsPerMeasure(kuden)[0]).toBe(beats)
    })

    it.each([
      ['doko', 'do ko'],
      ['dkdk', 'd k d k'],
      ['donndon', 'donn don'],
      ['donnnkonnn', 'donnn konnn'],
      ['dondoko', 'don do ko'],
      ['cacannrara', 'ca cann ra ra'],
      ['d/2k/2d/4k/4d', 'd/2 k/2 d/4 k/4 d'],
      ['d/2x2', 'd/2 x2'],
      ['dx/kx//d', 'd x/ k x// d'],
    ])('reads %s as %s', (joined, apart) => {
      const separate = apart.split(' ').map((token) => translate(token).replace('|', ''))
      expect(translate(joined).replace(/\|/g, '')).toBe(separate.join(''))
      expect(translate(apart)).toBe(translate(joined))
    })

    it('splits and ties long notes at the bar line', () => {
      expect(translate('don donnn')).toBe('cc3-|c')
      expect(translate('don don don konn')).toBe('cccA-|A')
      expect(translate('do cannn')).toBe('c/!style=rhythm!c3-!style=x!c/-|!style=x!c/')
    })

    it('gives a dotted rim hit the head of its own length', () => {
      expect(translate('can. cann.')).toBe('!style=x!c3/2!style=rhythm!c2-!style=x!c/-|!style=x!c/')
      expect(translate('cann.')).toBe('!style=rhythm!c3')
    })
  })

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
    it('keeps the spelled length of the note after the dot', () => {
      expect(translate('don.do don don')).toBe('c3/2c/cc|')
      expect(translate('do.k don don don')).toBe('c3/4A//ccc|')
      expect(translate('donn. don')).toBe('c3c|')
    })

    it('splits a dotted note at the bar line', () => {
      expect(translate('don don don don don don do don.do')).toBe(
        'cccc|ccc/c3/2|c/'
      )
    })

    it('ignores an ellipsis and a numbered line', () => {
      expect(translate('don... kon\n2. don')).toBe('cAc')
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
    'don donnn k konn. d/2 k/2 d/4 k/4 can. rannn do',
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

    it('cannot add lines to the score', () => {
      expect(drawnTitle('One\nK: C\r\nabc')).toBe('One K: C abc')
      expect(kudenToAbc('don', 'One\nK: C')).toBe('X:1\nT: One K: C\n' + HEADER.slice(4) + 'c')
    })

    it('is not cut at a percent sign', () => {
      expect(drawnTitle('100% Taiko')).toBe('100％ Taiko')
    })
  })

  describe('tempo', () => {
    it('reaches the score, and changes nothing when missing', () => {
      const [tune] = parseOnly(kudenToAbc('don', 'Matsuri', 120)) as any[]
      expect(tune.warnings).toBeUndefined()
      expect(tune.metaText.tempo).toMatchObject({ duration: [0.25], bpm: 120 })
      expect(kudenToAbc('don', 'Matsuri', undefined)).toBe(kudenToAbc('don', 'Matsuri'))
    })
  })

  it('tells which text each note comes from', () => {
    const kuden = 'İ hey Don  d o ko.\nx2 . konnn su'
    const { abc, notes } = translateKuden(kuden)
    expect(notes.map(({ from, to }) => kuden.slice(from, to))).toEqual([
      'Don', 'd o', 'ko.', 'x2 .', 'konnn', 'su',
    ])
    expect(abc.slice(notes[2].abcFrom, notes[2].abcTo)).toBe('A3/4')
    expect(notes[0].abcFrom).toBe(HEADER.length)
    expect(notes.slice(1).map(({ abcFrom }) => abcFrom)).toEqual(notes.slice(0, -1).map(({ abcTo }) => abcTo))
  })

  describe('sections', () => {
    it('writes the name above a new line', () => {
      expect(translate('[Intro]\ndon don don don\n\n [Parte A] kon')).toBe('P:Intro\ncccc|\nP:Parte A\nA')
    })

    it('fills the measure before a section with rests, so the next one starts on the beat', () => {
      const kuden = 'don don do\n[Dora]\ndon don don don'
      expect(translate(kuden)).toBe('ccc/z3/2|\nP:Dora\ncccc|')
      expect(drawnBeatsPerMeasure(kuden)).toEqual([4, 4, 0])
      expect(translateKuden(kuden).notes).toHaveLength(7)
    })

    it('never reads a name as kuden, even before its bracket is closed', () => {
      for (const name of ['[don kon', '[don kon]', '[ran can] ']) expect(translate(`don\n${name}`)).not.toMatch(/c.*[cA]/)
      expect(translate('[Ran')).toBe('')
    })

    it('ignores brackets in the middle of a line, and empty ones', () => {
      expect(translate('don [x] don')).toBe('czc')
      expect(translate('don\n[]\ndon')).toBe('cc')
    })

    it('cannot add lines or comments to the score', () => {
      const [tune] = parseOnly(kudenToAbc('[50%\u2028K: C]\ndon')) as any[]
      expect(tune.warnings).toBeUndefined()
      expect(tune.lines[0].staff[0].voices[0][0]).toMatchObject({ el_type: 'part', title: '50％ K: C' })
    })
  })
})
