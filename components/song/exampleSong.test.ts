import { parseOnly } from 'abcjs'
import kudenToAbc, { SPELLINGS, hasTaikoNumbers, parseSections, translateKuden } from '../hooks/kudenToAbc'
import { LANGUAGES, messagesIn } from '../i18n/language'
import { EXAMPLE_SONG, exampleSongIn, isExampleSong } from './exampleSong'
import { songFromJson, songToJson } from './song'

const { title, kuden, tempo } = EXAMPLE_SONG
const written = translateKuden(kuden).notes.map(({ from, to }) => kuden.slice(from, to))

describe('the example song', () => {
  // A new spelling fails here until the example uses it.
  it.each(SPELLINGS)('uses %s', (spelling) => {
    expect(written).toContain(spelling)
  })

  // Notation that is not a spelling. Add new kinds here.
  it.each<[string, () => boolean]>([
    ['a dotted note', () => written.some((note) => note.endsWith('.'))],
    ['sections', () => parseSections(kuden).filter(({ name }) => name).length > 1],
    ['taikos that play together', () => parseSections(kuden).some(({ passages }) => passages.length > 2)],
    ['two of the same taiko', () => hasTaikoNumbers(kuden)],
    ['a measure left short before a section', () => /z\|\n(\[V:.*\n)*P:/.test(kudenToAbc(kuden))],
  ])('uses %s', (_, isUsed) => {
    expect(isUsed()).toBe(true)
  })

  it('has nothing that is not notation', () => {
    const names = /^(\[.*\]$|\w+( \d)?:)/gm
    expect(written.join('')).toBe(kuden.replace(names, '').replace(/\s/g, ''))
  })

  it('draws whole measures, without warnings', () => {
    const [tune] = parseOnly(kudenToAbc(kuden, title, tempo)) as any[]
    expect(tune.warnings).toBeUndefined()
    expect(kudenToAbc(kuden)).toMatch(/\|\n?$/)
    // One line of kuden is one measure, so that it is easy to follow.
    const lines = kuden.split('\n').filter((line) => line && !line.startsWith('['))
    const measures = kudenToAbc(kuden).match(/[^|\]\n]*[cAz][^|\n]*\|/g)!
    // Taikos that are silent have whole rests, and so does the line "x4".
    const played = measures.filter((measure) => !measure.endsWith('z4|'))
    expect(played).toHaveLength(lines.filter((line) => line !== 'x4').length)
  })

  it.each(LANGUAGES)('changes only its names in $name', ({ language }) => {
    const { exampleSections } = messagesIn(language)
    const names = [...kuden.matchAll(/^\[(.+)\]$/gm)].map((match) => match[1])
    // A new section needs a name in every language.
    expect(Object.keys(exampleSections)).toEqual(names)

    const song = exampleSongIn(messagesIn(language))
    expect(parseSections(song.kuden).slice(1).map(({ name }) => name)).toEqual(Object.values(exampleSections))
    expect(song.kuden.replace(/^\[.*\]$/gm, '[]')).toBe(kuden.replace(/^\[.*\]$/gm, '[]'))
    expect(isExampleSong(song)).toBe(true)
    expect(isExampleSong({ ...song, kuden: `${song.kuden} don` })).toBe(false)
  })

  it('can be shared and saved', () => {
    expect(songFromJson(songToJson(EXAMPLE_SONG))).toEqual({ song: EXAMPLE_SONG })
  })
})
