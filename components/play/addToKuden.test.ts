import addToKuden from './addToKuden'
import { eventsOf, parseSections } from '../hooks/kudenToAbc'
import { TAIKOS } from '../song/taikos'

describe('adding a take to a song', () => {
  it.each([
    ['', 'kon', 'kon'],
    ['don\n', 'kon', 'don m m m\nkon'],
    ['don don don don', 'kon', 'don don don don\nkon'],
  ])('puts it on a new measure after %j', (kuden, take, expected) => {
    expect(addToKuden(kuden, take)).toBe(expected)
  })

  it('stays with the okedo when the song ends with another taiko', () => {
    const [okedo, shime] = TAIKOS
    const kuden = addToKuden('[A]\ndon don don\nshime: doko', 'kon')
    expect(kuden).toBe('[A]\ndon don don\nshime: doko\nokedo: m kon')
    const { passages } = parseSections(kuden).at(-1)!
    expect(eventsOf(passages, okedo)).toHaveLength(5)
    expect(eventsOf(passages, shime)).toHaveLength(2)
  })
})
