import addTaikoLine, { taikosToAdd } from './addTaikoLine'
import { TAIKOS, partName } from '../song/taikos'

const shime = { taiko: TAIKOS[1], player: '' }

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
  ['', 'Okedo | Shime | Oodaiko'],
  ['don', 'Okedo, + | Shime | Oodaiko'],
  ['shime Rui: don', 'Okedo | Shime, Shime Rui, + | Oodaiko'],
  // In any section, so that a new section can have the same ones.
  ['[A]\nokedo Ana: don\nokedo ANA: don\n[B]\n', 'Okedo, Okedo Ana, + | Shime | Oodaiko'],
])('offers another of a taiko that is in the song: %j', (kuden, offered) => {
  const names = taikosToAdd(kuden).map(({ parts, canAddAnother }) =>
    [...parts.map(partName), ...(canAddAnother ? ['+'] : [])].join(', ')
  )
  expect(names.join(' | ')).toBe(offered)
})

it('tells where the name of the player is', () => {
  const { text, cursor, player } = addTaikoLine('don\n[B]\n', 1, { ...shime, player: 'Nome' })
  expect(text).toBe('don\nshime Nome: \n\n[B]\n')
  expect(text.slice(player.from, player.to)).toBe('Nome')
  expect(text.slice(0, cursor)).toBe('don\nshime Nome: ')
})
