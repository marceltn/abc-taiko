export interface Taiko {
  // As on the score, and in lower case as the button writes it in the kuden. The
  // same in every language, like don and kon.
  name: string
  // Other ways to write it in the kuden, in lower case.
  aliases?: string[]
}

// To add a taiko, add it here. Never remove a name or an alias: songs already
// saved use it.
export const TAIKOS: Taiko[] = [
  { name: 'Okedo' },
  { name: 'Shime' },
  { name: 'Oodaiko', aliases: ['odaiko', 'ōdaiko'] },
]

// A song can have more than one of the same taiko, told apart by a name, such as
// "okedo Ana" and "okedo Rui".
export interface Part {
  taiko: Taiko
  // Empty for the one with no name.
  player: string
}

// The one that plays what has nothing before it.
export const MAIN_PART: Part = { taiko: TAIKOS[0], player: '' }

// Capital letters make no difference: the keyboard of a phone adds them alone.
const keyOf = ({ player }: Part) => player.normalize('NFC').toLowerCase()

export const isSamePart = (a: Part, b: Part): boolean => a.taiko === b.taiko && keyOf(a) === keyOf(b)

// Each part once, as it was first written.
export const uniqueParts = (parts: Part[]): Part[] =>
  parts.filter((part, i) => parts.findIndex((other) => isSamePart(other, part)) === i)

export const partName = ({ taiko, player }: Part): string => [taiko.name, player].filter(Boolean).join(' ')

// As the button writes it in the kuden.
export const partInKuden = ({ taiko, player }: Part): string => partName({ taiko: { name: taiko.name.toLowerCase() }, player })
