import type { Messages } from '../i18n/en'
import { LANGUAGES, messagesIn } from '../i18n/language'
import { isSameSong, type Song } from './song'

// A song that uses everything the notation can do, one kind of thing in each
// section. New notation must be added here and to the note guide: the tests fail
// for a spelling that is missing. Required, so that a new field of a song must
// be added too. The names of the sections are translated in components/i18n/.
export const EXAMPLE_SONG: Required<Song> = {
  title: 'Example song',
  tempo: 100,
  kuden: `[Intro]
donnn
donn konn
don don doko don
don don don

[Part A]
don doko don doko
don dkdk don. ko
don doko don doko
do don do donn

[Part B - rim]
cannn
rannn
cann rann
can ran cara can
cara crcr can ran

[Part C - rests]
don m kon m
don su do x kon
do x/ ko x/ d s k s d x// k x//
don x1 x2
don x3
x4

[Part D - fast]
don d/2k/2d/2k/2 do don kon
can c/2r/2c/2r/2 ca can ran
don do. d/4k/4d/4k/4 don kon
can ca. c/4r/4c/4r/4 can ran

[Part E - taikos]
okedo: don doko don doko
don don donn
okedo Ana: can can can can
can can cann
shime: doko doko doko doko
doko doko doko don
oodaiko: donn donn
donnn

[Ending]
doko doko dkdk don
konnn
don kon donn`,
}

// The notation is the same in every language. Only the names change.
export const exampleSongIn = ({ exampleSong, exampleSections }: Messages): Required<Song> => {
  const names: Record<string, string | undefined> = exampleSections
  return {
    ...EXAMPLE_SONG,
    title: exampleSong,
    kuden: EXAMPLE_SONG.kuden.replace(/^\[(.+)\]$/gm, (_, name) => `[${names[name] ?? name}]`),
  }
}

// In any language: the person may have changed it after opening the example.
export const isExampleSong = (song: Song): boolean =>
  LANGUAGES.some(({ language }) => isSameSong(song, exampleSongIn(messagesIn(language))))
