import addToKuden from './addToKuden'
import { eventsOf, parseSections } from '../hooks/kudenToAbc'
import { MAIN_PART } from '../song/taikos'

describe('adding a take to a song', () => {
  it.each([
    ['', 'kon', 'kon'],
    ['don\n', 'kon', 'don m m m\nkon'],
    ['don don don don', 'kon', 'don don don don\nkon'],
  ])('puts it on a new measure after %j', (kuden, take, expected) => {
    expect(addToKuden(kuden, take)).toBe(expected)
  })

  it('stays with the okedo when the song ends with another taiko', () => {
    const kuden = addToKuden('[A]\ndon don don\nshime: doko', 'kon')
    expect(kuden).toBe('[A]\ndon don don\nshime: doko\nokedo: m kon')
    const { passages } = parseSections(kuden).at(-1)!
    expect(eventsOf(passages, MAIN_PART)).toHaveLength(5)
    expect(passages.at(-2)!.events).toHaveLength(2)
  })

  it('goes to the first okedo when the song ends with the second', () => {
    expect(addToKuden('okedo: x4\nokedo 2: x4', 'kon')).toBe('okedo: x4\nokedo 2: x4\nokedo: kon')
    expect(addToKuden('okedo 1: x4', 'kon')).toBe('okedo 1: x4\nkon')
  })
})
