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

// The one that plays what has no name before it.
export const MAIN_TAIKO = TAIKOS[0]
