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
    const written = notes.map((note) => note.written.map(({ abcFrom, abcTo }) => abc.slice(abcFrom, abcTo)))
    expect(written).toEqual([['c'], ['c/'], ['A3/4'], ['z3/2z//', 'zz//'], ['A2-A3/4-', 'A-A//'], ['z/']])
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

  describe('taikos', () => {
    // What abcjs draws: for each line, each taiko by its short name.
    const drawnLines = (kuden: string) => {
      const [tune] = parseOnly(kudenToAbc(kuden)) as any[]
      expect(tune.warnings).toBeUndefined()
      return tune.lines.map((line: any) =>
        line.staff.map((staff: any) => {
          const voice: any[] = staff.voices[0]
          const beats = voice.reduce((total, { duration = 0 }) => total + duration * 4, 0)
          const hits = voice.filter(({ pitches }) => pitches).length
          return `${staff.title}: ${hits} hits, ${beats} beats`
        })
      )
    }
    const body = (kuden: string) => kudenToAbc(kuden).split('stafflines=1\n')[1]

    it('draws one line for each, with the same measures', () => {
      const kuden = 'don don don don\nkon kon kon kon\nshime: doko doko don don\noodaiko: donn'
      expect(body(kuden)).toBe('[V:1]cccc|AAAA|\n[V:2]c/A/c/A/cc|z4|\n[V:3]c2z2|z4|')
      expect(drawnLines(kuden)).toEqual([
        ['Okedo: 8 hits, 8 beats', 'Shime: 6 hits, 8 beats', 'Oodaiko: 1 hits, 8 beats'],
      ])
    })

    it('goes on with the same taiko in the next lines, and with the okedo in a new section', () => {
      expect(body('shime: don\nkon\n[A]\nkon')).toBe('[V:1]cAz2|\n[V:2]z4|\nP:A\n[V:1]""z4|\n[V:2]Az3|')
      expect(body('shime: don\nokedo: kon\nshime: ran')).toBe('[V:1]c!style=x!Az2|\n[V:2]Az3|')
    })

    it('draws a song for a single taiko, with its name', () => {
      expect(drawnLines('shime: don don don don')).toEqual([['Shime: 4 hits, 4 beats']])
      expect(body('shime: don kon')).toBe('[V:1]cA')
    })

    it.each(['shime: don', 'SHIME:don', '  Shime : don', 'shime： don', '[A] shime: don'])('reads %s', (kuden) => {
      expect(drawnLines(kuden)).toEqual([['Shime: 1 hits, 1 beats']])
    })

    it.each(['oodaiko: don', 'Odaiko: don', 'Ōdaiko: don'])('reads %s', (kuden) => {
      expect(drawnLines(kuden)).toEqual([['Oodaiko: 1 hits, 1 beats']])
    })

    it('draws two of the same taiko together, each with its name below', () => {
      expect(drawnLines('don x3\nshime: don don x2\nokedo Ana: don don don x1')).toEqual([
        ['Okedo: 1 hits, 4 beats', 'Okedo\\nAna: 3 hits, 4 beats', 'Shime: 2 hits, 4 beats'],
      ])
      expect(drawnLines('[A]\nokedo Ana: don x3\n[B]\nokedo Rui: don don x2')).toEqual([
        ['Okedo\\nAna: 1 hits, 4 beats'],
        ['Okedo\\nAna: 0 hits, 4 beats', 'Okedo\\nRui: 2 hits, 4 beats'],
      ])
    })

    it('knows the same player with other capitals and spaces', () => {
      expect(drawnLines('okedo  João  Rui : don\nOkedo joão rui: kon')).toEqual([['Okedo\\nJoão Rui: 2 hits, 2 beats']])
      expect(drawnLines('okedo 2: don\nokedo2: kon')).toEqual([['Okedo\\n2: 2 hits, 2 beats']])
    })

    it('never reads the name of a player as kuden', () => {
      expect(body('okedo Don Ran: kon')).toBe('[V:1]A')
    })

    it('cannot add to the score with the name of a player, and cuts a long one', () => {
      expect(drawnLines('okedo "50%\\n" x: don')).toEqual([['Okedo\\n”50％＼n” x: 1 hits, 1 beats']])
      expect(drawnLines('okedo Maximiliana Augusta: don')).toEqual([['Okedo\\nMaximiliana…: 1 hits, 1 beats']])
    })

    it.each(['okedo Ana don', 'okedo Ana\n: don', 'okedo [Ana]: don'])('does not read %j as a taiko', (kuden) => {
      expect(kudenToAbc(kuden)).not.toContain('V:')
    })

    it('leaves out the taikos that are silent in a section, but never the first one', () => {
      expect(
        drawnLines('[A]\ndon x3\n[B]\nshime: don x3\n[C]\noodaiko: don x3\nshime: x4\n[D]\nx4')
      ).toEqual([
        ['Okedo: 1 hits, 4 beats'],
        ['Okedo: 0 hits, 4 beats', 'Shime: 1 hits, 4 beats'],
        ['Okedo: 0 hits, 4 beats', 'Shime: 0 hits, 4 beats', 'Oodaiko: 1 hits, 4 beats'],
        ['Okedo: 0 hits, 4 beats'],
      ])
    })

    it('keeps a taiko in every line of a section in which it plays', () => {
      const four = 'don don don don '
      expect(drawnLines(`${four.repeat(9)}\nshime: x4 x4 x4 x4 ${four}`)).toEqual([
        ['Okedo: 16 hits, 16 beats', 'Shime: 0 hits, 16 beats'],
        ['Okedo: 16 hits, 16 beats', 'Shime: 4 hits, 16 beats'],
        ['Okedo: 4 hits, 4 beats', 'Shime: 0 hits, 4 beats'],
      ])
    })

    it('finds each note where abcjs reads it, also past the end of a line', () => {
      const kuden = 'x4 x4 x4 don don don do donnn kon\nshime: su x4 x4 x4 x4 ran'
      const { abc, notes } = translateKuden(kuden)
      const [tune] = parseOnly(abc) as any[]
      const starts = tune.lines
        .flatMap((line: any) => line.staff.flatMap((staff: any) => staff.voices[0]))
        .filter(({ el_type }: any) => el_type === 'note')
        .map(({ startChar }: any) => startChar)
      const startsOf = (word: string) => {
        const note = notes.find(({ from, to }) => kuden.slice(from, to) === word)!
        return note.written.map(({ abcFrom, abcTo }) =>
          starts.filter((start: number) => start >= abcFrom && start < abcTo).map((start: number) => abc.slice(start, start + 2))
        )
      }
      // Half a beat before the line ends, and the rest in the next line.
      expect(startsOf('donnn')).toEqual([['c/'], ['c3', 'c/']])
      // This one starts in a line with nothing else to play, which has a mark.
      expect(startsOf('su')).toEqual([['""']])
      expect(startsOf('ran')).toEqual([['!s']])
      expect(notes.map(({ from }) => from)).toEqual([...notes.map(({ from }) => from)].sort((a, b) => a - b))
    })

    // Text that already meant something else keeps its meaning.
    it.each([
      ['don shime: don', 'a name in the middle of a line'],
      ['shime don', 'a name with no colon'],
      ['okedos: don', 'a longer word'],
      ['nagado: don', 'a name that is not on the list'],
    ])('does not read %s as a taiko: %s', (kuden) => {
      expect(kudenToAbc(kuden)).not.toContain('V:')
    })
  })
})
