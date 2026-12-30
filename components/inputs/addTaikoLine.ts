import { parseSections, partsIn, sectionEnd } from '../hooks/kudenToAbc'
import { TAIKOS, partInKuden, uniqueParts, type Part } from '../song/taikos'

// What the button offers for each taiko: the one with no name, those that the
// song already has, and another one if it has any.
export const taikosToAdd = (kuden: string) => {
  const used = partsIn(parseSections(kuden))
  return TAIKOS.map((taiko) => {
    const same = used.filter((part) => part.taiko === taiko)
    return { taiko, parts: uniqueParts([{ taiko, player: '' }, ...same]), canAddAnother: same.length > 0 }
  })
}

// Puts a taiko at the end of the section at a position of the kuden, after what
// the others play there. Its hits go at cursor, and its player is at the place
// from player.from to player.to.
export default function addTaikoLine(kuden: string, position: number, part: Part) {
  const end = sectionEnd(kuden, position)
  const before = kuden.slice(0, end).trimEnd()
  const name = `${before && `${before}\n`}${partInKuden(part)}`
  const start = `${name}: `
  const after = kuden.slice(end)
  return {
    text: after ? `${start}\n\n${after}` : start,
    cursor: start.length,
    player: { from: name.length - part.player.length, to: name.length },
  }
}
