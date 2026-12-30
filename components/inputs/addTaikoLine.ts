import { sectionEnd } from '../hooks/kudenToAbc'
import type { Taiko } from '../song/taikos'

// Puts the name of a taiko at the end of the section at a position of the
// kuden, after what the other taikos play there. cursor is where its hits go.
export default function addTaikoLine(kuden: string, position: number, { name }: Taiko) {
  const end = sectionEnd(kuden, position)
  const before = kuden.slice(0, end).trimEnd()
  const start = `${before && `${before}\n`}${name.toLowerCase()}: `
  const after = kuden.slice(end)
  return { text: after ? `${start}\n\n${after}` : start, cursor: start.length }
}
