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

// A song can have more than one of the same taiko, such as "okedo" and "okedo 2".
export interface Part {
  taiko: Taiko
  // From 1. The first one may be written with or without it.
  number: number
}

// A single digit, as the kuden reads it.
export const MAX_NUMBER = 9

// Every part there can be, once, so that parts can be compared with ===. In the
// order of the list, with the ones of the same taiko together.
export const PARTS: Part[] = TAIKOS.flatMap((taiko) =>
  Array.from({ length: MAX_NUMBER }, (_, i) => ({ taiko, number: i + 1 }))
)

// The one that plays what has no name before it.
export const MAIN_PART = PARTS[0]

// The name of a part, as the button writes it, but not in lower case.
export const partName = ({ taiko, number }: Part): string => (number === 1 ? taiko.name : `${taiko.name} ${number}`)
