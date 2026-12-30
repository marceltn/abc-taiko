import { parseSections, sectionEnd } from '../hooks/kudenToAbc'
import { MAX_NUMBER, PARTS, partName, type Part } from '../song/taikos'

// What the button offers: every taiko, the ones the song has more than one of, and
// one more of each that it has.
export const partsToAdd = (kuden: string): Part[] => {
  const used = parseSections(kuden)
    .flatMap(({ passages }) => passages)
    .filter(({ events }) => events.length > 0)
    .map(({ part }) => part)
  return PARTS.filter((part) => {
    const numbers = used.filter(({ taiko }) => taiko === part.taiko).map(({ number }) => number)
    return part.number <= Math.min(Math.max(0, ...numbers) + 1, MAX_NUMBER)
  })
}

// Puts the name of a taiko at the end of the section at a position of the
// kuden, after what the other taikos play there. cursor is where its hits go.
export default function addTaikoLine(kuden: string, position: number, part: Part) {
  const end = sectionEnd(kuden, position)
  const before = kuden.slice(0, end).trimEnd()
  const start = `${before && `${before}\n`}${partName(part).toLowerCase()}: `
  const after = kuden.slice(end)
  return { text: after ? `${start}\n\n${after}` : start, cursor: start.length }
}
