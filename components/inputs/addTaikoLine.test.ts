import addTaikoLine from './addTaikoLine'
import { TAIKOS } from '../song/taikos'

const [, shime] = TAIKOS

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
