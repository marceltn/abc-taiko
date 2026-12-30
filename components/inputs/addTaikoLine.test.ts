import addTaikoLine, { partsToAdd } from './addTaikoLine'
import { parseSections } from '../hooks/kudenToAbc'
import { PARTS, partName } from '../song/taikos'

const shime = PARTS.find((part) => partName(part) === 'Shime')!

// The bar is the cursor, before and after.
it.each([
  ['|', 'shime: |'],
  ['do|n\nkon\n', 'don\nkon\nshime: |'],
  ['[A]\ndo|n\nkon\n\n[B]\ndon', '[A]\ndon\nkon\nshime: |\n\n[B]\ndon'],
  ['[A]\ndon\n\n|[B]\ndon', '[A]\ndon\n\n[B]\ndon\nshime: |'],
])('adds a taiko to the section of the cursor in %j', (written, expected) => {
  const { text, cursor } = addTaikoLine(written.replace('|', ''), written.indexOf('|'), shime)
  expect(`${text.slice(0, cursor)}|${text.slice(cursor)}`).toBe(expected)
})

it.each([
  ['', ['Okedo', 'Shime', 'Oodaiko']],
  ['don', ['Okedo', 'Okedo 2', 'Shime', 'Oodaiko']],
  ['shime: don', ['Okedo', 'Shime', 'Shime 2', 'Oodaiko']],
  // In any section, so that a new section can have the same ones.
  ['[A]\nokedo 2: don\n[B]\n', ['Okedo', 'Okedo 2', 'Okedo 3', 'Shime', 'Oodaiko']],
])('offers another of a taiko that is in the song: %j', (kuden, names) => {
  expect(partsToAdd(kuden).map(partName)).toEqual(names)
})

it('writes a name that the kuden reads as the same part', () => {
  for (const part of PARTS) {
    const { text } = addTaikoLine('', 0, part)
    expect(parseSections(`${text}don`)[0].passages.at(-1)!.part).toBe(part)
  }
  expect(partsToAdd('okedo 9: don').at(8)).toBe(PARTS[8])
})
