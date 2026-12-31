const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
const hits = (n: number) => count(n, 'hit', 'hits')
const songs = (n: number) => count(n, 'song', 'songs')

// Words of the notation (don, kon, can, ran and the rests) are the same in every
// language, so they are not here.
const en = {
  cancel: 'Cancel',
  close: 'Close',
  newSong: 'New song',
  saveBackup: 'Save backup',
  kuden: 'Kuden',
  tempo: 'Tempo',

  settings: 'Settings',
  language: 'Language',
  appearance: 'Appearance',
  colorModes: { light: 'Light', dark: 'Dark', system: 'Same as device' },

  play: 'Play',
  noteGuide: 'Note guide',
  // What a button of the top bar shows: a phone has little room there.
  noteGuideShort: 'Guide',
  closeNoteGuide: 'Close note guide',
  wholeNote: 'music notation whole note',
  halfNote: 'music notation half note',
  quarterNote: 'music notation quarter note',
  eighthNote: 'music notation eighth note',
  sixteenthNote: 'music notation sixteenth note',
  thirtySecondNote: 'music notation thirty-second note',
  sixtyFourthNote: 'music notation sixty-fourth note',
  quarterRest: 'music notation quarter note pause',
  eighthRest: 'music notation eighth note pause',
  sixteenthRest: 'music notation sixteenth note pause',
  // A page that explains the sung syllables, which most sources call kuchi shoga.
  kudenSource: {
    text: 'What is kuden (kuchi shoga)? UC Berkeley guide, page 13 (PDF)',
    url: 'https://calperformances.org/learn/k-12/pdf/2018-19/2019-KODO-engagement-guide-v3.pdf#page=13',
  },

  sections: 'Sections',
  sectionsHowTo: 'To name a part of the song, start a line with the name in brackets, or use Add section:',
  sectionsResult:
    'Any name works. It goes above the score, and the part starts on a new line. If the measure before it is not full, rests fill it.',
  partB: 'Part B',
  taikos: 'Several taikos',
  taikosHowTo: 'To write for more than one taiko, start a line with its name and a colon, or use Add taiko:',
  taikosResult: (names: string) =>
    `The next lines are for the same taiko, until another name or section. Each taiko gets its own line in the score, and a section shows only those that play in it, plus the first one of the song. What has no name is for the Okedo. For two of the same, give one a name: okedo Ana: gets its own line. Write the name the same way every time. Names: ${names}.`,
  dots: 'Dots',
  dotsHowTo: 'A dot makes the note before it half as long again: Don. lasts one and a half beats.',
  moreRests: 'More rests',
  moreRestsHowTo:
    'x2, x3 and x4 are rests of 2, 3 and 4 beats. x and x1 are the same as m, x/ is the same as su, and x// is the same as s.',

  exampleSong: 'Example song',
  openExample: 'Open the example song',
  songKept: 'Your song is kept in Songs',
  backToMySong: 'Back to my song',
  // The sections of the example song, by their name in English.
  exampleSections: {
    Intro: 'Intro',
    'Part A': 'Part A',
    'Part B - rim': 'Part B - rim',
    'Part C - rests': 'Part C - rests',
    'Part D - fast': 'Part D - fast',
    'Part E - taikos': 'Part E - taikos',
    Ending: 'Ending',
  },

  musicTitle: 'Music Title',
  // Stays short: the field is as narrow as three digits.
  tempoShort: 'Tempo',
  addSection: 'Add section',
  sectionName: 'Section',
  addTaiko: 'Add taiko',
  anotherTaiko: (name: string) => `Another ${name}`,
  playerName: 'Name',
  sheetMusic: 'Sheet Music',
  noErrors: 'No errors',

  share: 'Share',
  taikoScore: 'Taiko score',
  tooLongForLink: 'This score is too long to fit in a link. Try sharing it in two parts.',
  linkCopied: 'Link copied',
  shareThisScore: 'Share this score',
  copyThisLink: 'Copy this link and send it.',
  link: 'Link',
  sharedScore: 'Shared score',
  editCopy: 'Edit a copy',
  writeScore: 'Write a score',
  linkProblems: {
    broken: {
      heading: 'This link is incomplete',
      advice: 'Part of it was probably lost on the way. Ask for the link again, or copy all of it.',
    },
    newer: {
      heading: 'This score needs a newer version of the page',
      advice: 'Reload the page to update it.',
    },
    'too-long': {
      heading: 'This score is too long to open',
      advice: 'Ask for it in smaller parts.',
    },
  },

  songs: 'Songs',
  yourSongs: 'Your songs',
  closeSongs: 'Close songs',
  untitled: 'Untitled',
  copyOf: (title: string) => `${title} (copy)`,
  noSongs: 'No songs yet. What you write is saved here by itself.',
  noKuden: 'No kuden',
  optionsFor: (name: string) => `Options for ${name}`,
  rename: 'Rename',
  duplicate: 'Duplicate',
  delete: 'Delete',
  deleted: (name: string) => `Deleted ${name}`,
  undo: 'Undo',
  renameSong: 'Rename song',
  newTitle: 'New title',

  backup: 'Backup',
  backupAdvice:
    'Your songs are only in this browser. Safari can erase them if you use it for 7 days without opening this page. Keep a backup file in iCloud Drive or Google Drive, and load it here or on another device.',
  lastBackup: (date: string) => `Last backup: ${date}`,
  noBackup: 'No backup yet',
  loadBackup: 'Load backup',
  backupFile: 'Backup file',
  saveFailed: 'The browser could not save your last change. Save a backup now, before you close this page.',
  onlyInThisBrowser: (n: number) =>
    n === 1 ? '1 song is only in this browser' : `${n} songs are only in this browser`,
  backupFailed: (reason: string) => `${reason} Your songs did not change.`,
  backupTooBig: 'This file is too big to be a backup.',
  backupNotOpened: 'This file could not be opened.',
  backupNewer: 'This backup needs a newer version of the page. Reload the page and try again.',
  backupBroken: 'This file is not a backup of abc taiko, or part of it is missing.',
  backupNoRoom: 'There is no room in this browser for the songs of this backup.',
  songsAdded: (n: number) => `${songs(n)} added.`,
  songsKeptBoth: (n: number) =>
    `${songs(n)} differed from yours, so the other version was added with "(backup)" in the title.`,
  songsAlreadyHere: (n: number) => `${songs(n)} already here.`,
  songsUnreadable: (n: number) => `${songs(n)} could not be read.`,

  playTheTaiko: 'Play the taiko',
  bpm: (n: number) => `${n} bpm`,
  noteSpeed: 'Speed of the notes',
  normalNotes: 'Normal',
  fastNotes: 'Fast notes',
  normalNotesHint: 'For most songs: up to 2 hits per click, like “do ko”.',
  fastNotesHint: 'For parts with 3 or 4 hits per click, like “d k d k”. Play them slowly, or the rhythm may come out wrong.',
  switchNoteSpeed: 'Rhythm not right? Switch between Normal and Fast notes above the drum. No need to play again.',
  record: 'Record',
  stop: 'Stop',
  beforeTake: 'Four clicks, then play.',
  getReady: 'Get ready',
  recording: (n: number) => `Recording, ${hits(n)}`,
  emptyTake: 'No hits after the four clicks. Try again.',
  takeReady: (from: number, to: number) =>
    from === to ? `Recorded in measure ${from}.` : `Recorded in measures ${from} to ${to}.`,
  lastTake: 'Last recording',
  droppedHits: (n: number) =>
    `${hits(n)} left out for being too close to another one. Kuden cannot show both hands at once.`,
  tryFasterNotes: 'If they were fast notes, choose Fast notes above the drum.',
  doubtfulHits: (n: number, total: number) =>
    `${hits(n)} of ${total} fell almost halfway between two places, so check the rhythm. A slower tempo helps.`,
  redo: 'Redo',
  playAdvice:
    'Tap the drum to try it before you start. Bluetooth headphones delay the clicks, so play with the speaker or a cable.',
  backToEditor: 'Back to the editor',
  drum: 'Taiko: Kon on the left and Don on the right of the skin, Ran on the left and Can on the right of the rim',
  key: (name: string) => `key ${name}`,

  add: 'Add',
  listen: 'Listen',
  pause: 'Pause',
  playing: (measure: number) => `Playing, measure ${measure}`,
  paused: (measure: number) => `Paused at measure ${measure}`,
  whichTaiko: 'Which taiko',
  passage: 'Which part',
  wholeSong: 'Whole song',
  songStart: 'Start of the song',
  chooseMeasures: 'Choose measures',
  newSection: 'New section',
  fromMeasure: 'From measure',
  toMeasure: 'To measure',
  afterMeasure: (n: number) => `After ${n}`,
  untilIStop: 'Until I stop',
  measureHint: 'A measure is 4 clicks. Its number is at the start of each line of the score.',
  // What the two buttons will do. name is a taiko.
  planStart: (name: string) => `Record starts the song with the ${name}.`,
  planEnd: (name: string) => `Listen plays all of it. Record adds the ${name} after the end.`,
  planRange: (name: string, from: number, to: number) =>
    from === to
      ? `Record changes only the ${name}, in measure ${from}. The others play along.`
      : `Record changes only the ${name}, in measures ${from} to ${to}. The others play along.`,
  planOpen: (name: string, from: number) => `Record writes only the ${name}, from measure ${from} until you stop.`,
  continueFrom: (n: number) => `Continue from measure ${n}`,
  takeDoesNotFit:
    'Not recorded: a very fast note crosses into these measures. Choose one more measure before or after. Your song did not change.',
  useTempo: (n: number) => `Use ${n} bpm in the song`,
}

// The other languages must have every one of these texts, or the build fails.
export type Messages = typeof en

export default en
