import React from 'react'
import HelpTable from './HelpTable'
import HelpWriting from './HelpWriting'


const notes = [
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a0/Music-wholenote.svg/250px-Music-wholenote.svg.png',
      noteAlt: 'music notation whole note',
      kuden: 'Donnn Konnn Cannn Rannn',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/Music-halfnote.svg/250px-Music-halfnote.svg.png',
      noteAlt: 'music notation half note',
      kuden: 'Donn Konn Cann Rann',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/f/fb/Music-quarternote.svg/250px-Music-quarternote.svg.png',
      noteAlt: 'music notation quarter note',
      kuden: 'Don Kon Can Ran',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5b/Music-eighthnote.svg/250px-Music-eighthnote.svg.png',
      noteAlt: 'music notation eighth note',
      kuden: 'Do Ko Ca Ra',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/57/Music-sixteenthnote.svg/250px-Music-sixteenthnote.svg.png',
      noteAlt: 'music notation sixteenth note',
      kuden: 'D K C R',
  },
  {
      noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b1/Music-thirtysecondnote.svg/250px-Music-thirtysecondnote.svg.png',
      noteAlt: 'music notation thirty-second note',
      kuden: 'D/2 K/2 C/2 R/2',
  },
  {
      noteUrl: '/sixty-fourth-note.svg',
      noteAlt: 'music notation sixty-fourth note',
      kuden: 'D/4 K/4 C/4 R/4',
  },
]

const pauses = [
  {
    noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8c/Crochet2.svg/330px-Crochet2.svg.png',
    noteAlt: 'music notation quarter note pause',
    kuden: 'm',
  },
  {
    noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/7c/Music-eighthrest.svg/330px-Music-eighthrest.svg.png',
    noteAlt: 'music notation eighth note pause',
    kuden: 'su',
  },
  {
    noteUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/4d/Music-sixteenthrest.svg/330px-Music-sixteenthrest.svg.png',
    noteAlt: 'music notation sixteenth note pause',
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
        title="Notes"
        dict={notes}
        compact={compact}
      />
      <HelpTable
        title="Notes"
        dict={pauses}
        compact={compact}
      />
      {compact && <HelpWriting />}
    </>
  )
}
