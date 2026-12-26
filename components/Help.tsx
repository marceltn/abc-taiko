import React from 'react'
import HelpTable, { type HelpTableItem } from './HelpTable'
import HelpWriting from './HelpWriting'


const notes: HelpTableItem[] = [
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Music-wholenote.svg/250px-Music-wholenote.svg.png',
      noteAlt: 'wholeNote',
      kuden: 'Donnn Konnn Cannn Rannn',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Music-halfnote.svg/250px-Music-halfnote.svg.png',
      noteAlt: 'halfNote',
      kuden: 'Donn Konn Cann Rann',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Music-quarternote.svg/250px-Music-quarternote.svg.png',
      noteAlt: 'quarterNote',
      kuden: 'Don Kon Can Ran',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Music-eighthnote.svg/250px-Music-eighthnote.svg.png',
      noteAlt: 'eighthNote',
      kuden: 'Do Ko Ca Ra',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Music-sixteenthnote.svg/250px-Music-sixteenthnote.svg.png',
      noteAlt: 'sixteenthNote',
      kuden: 'D K C R',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Music-thirtysecondnote.svg/250px-Music-thirtysecondnote.svg.png',
      noteAlt: 'thirtySecondNote',
      kuden: 'D/2 K/2 C/2 R/2',
  },
  {
      noteUrl: '/sixty-fourth-note.svg',
      noteAlt: 'sixtyFourthNote',
      kuden: 'D/4 K/4 C/4 R/4',
  },
]

const pauses: HelpTableItem[] = [
  {
    noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Crochet2.svg/330px-Crochet2.svg.png',
    noteAlt: 'quarterRest',
    kuden: 'm',
  },
  {
    noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Music-eighthrest.svg/330px-Music-eighthrest.svg.png',
    noteAlt: 'eighthRest',
    kuden: 'su',
  },
  {
    noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Music-sixteenthrest.svg/330px-Music-sixteenthrest.svg.png',
    noteAlt: 'sixteenthRest',
    kuden: 's',
  }
]

interface HelpProps {
  compact?: boolean
}

export const Help = ({ compact }: HelpProps) => {
  return (
    <>
      {/* The large pictures of wide screens would push it far down the page. */}
      {!compact && <HelpWriting />}
      <HelpTable
        dict={notes}
        compact={compact}
      />
      <HelpTable
        dict={pauses}
        compact={compact}
      />
      {compact && <HelpWriting />}
    </>
  )
}
