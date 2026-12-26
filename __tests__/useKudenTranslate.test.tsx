import { render } from '@testing-library/react'
import useKudenTranslate from '@/components/hooks/useKudenTranslate'

const HEADER = 'X:1\nM: 4/4\nL: 1/4\nK: stafflines=1\n'

const translate = (kuden: string) => {
  let abc = ''
  const Probe = () => {
    abc = useKudenTranslate(kuden)[1]
    return null
  }
  render(<Probe />)
  expect(abc.startsWith(HEADER)).toBe(true)
  return abc.slice(HEADER.length)
}

describe('useKudenTranslate', () => {
  it.each([
    ['don', 'c'],
    ['kon', 'A'],
    ['can', '!style=x!c'],
    ['ran', '!style=x!A'],
    ['do', 'c/'],
    ['ko', 'A/'],
    ['ca', '!style=x!c/'],
    ['ra', '!style=x!A/'],
    ['d', 'c//'],
    ['k', 'A//'],
    ['c', '!style=x!c//'],
    ['r', '!style=x!A//'],
  ])('translates the note %s', (kuden, abc) => {
    expect(translate(kuden)).toBe(abc)
  })

  it.each([
    ['s', 'z//'],
    ['x//', 'z//'],
    ['su', 'z/'],
    ['x/', 'z/'],
    ['m', 'z'],
    ['x', 'z'],
    ['x1', 'z'],
    ['x2', 'z2'],
    ['x3', 'z3'],
  ])('translates the rest %s', (kuden, abc) => {
    expect(translate(kuden)).toBe(abc)
  })

  it('returns only the header for empty input', () => {
    expect(translate('')).toBe('')
  })

  it('ignores case and spaces', () => {
    expect(translate('DON Do Ko')).toBe(translate('dondoko'))
    expect(translate('DON Do Ko')).toBe('cc/A/')
  })

  it('translates a dot into a dotted rhythm', () => {
    expect(translate('do.ko')).toBe('c/>A/')
  })

  it('closes a measure after four beats', () => {
    expect(translate('don don don don kon')).toBe('cccc|A')
    expect(translate('don doko don doko don')).toBe('cc/A/cc/A/|c')
  })

  it('closes a measure after a four-beat rest', () => {
    expect(translate('x4 don')).toBe('z4|c')
  })

  it('breaks the line after four measures', () => {
    expect(translate('x4 x4 x4 x4 don')).toBe('z4|z4|z4|z4|\nc')
  })

  // Known bug: the bar line is dropped when a note crosses the end of a measure.
  // This fails as soon as the bug is fixed; change it to a regular `it` then.
  it.failing('keeps the bar line when a note crosses the measure', () => {
    expect(translate('don don don do don kon')).toContain('|')
  })
})
