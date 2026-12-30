import React, { useEffect, useRef, useState } from 'react'
import type * as Abcjs from 'abcjs'
import { Box } from '@mui/material'
import type { NotePlace } from './hooks/kudenToAbc'
import useMessages from './i18n/useMessages'

interface AbcRenderProps {
  abc: string
  staffWidth: number
  // The rest is only for a score that is being written.
  notes?: NotePlace[]
  // Position of the cursor in the kuden. Its note is marked and kept on screen.
  cursor?: number | null
  // What covers the top of the screen while writing.
  coverRef?: React.RefObject<HTMLElement | null>
  onNoteClick?: (note: NotePlace) => void
}

// Drawing takes a moment in a long song, so it waits for a pause in the typing.
const TYPING_PAUSE = 300
const CURSOR_PAUSE = 100
// Reach of a tap around a note, which is much smaller than a finger.
const TAP_REACH = 24
// Space above the marked note, for the stems and beams of its staff.
const STAFF_ROOM = 40

const CURRENT = 'current-note'

interface DrawnNote {
  note: NotePlace
  // More than one when the note is split by a bar line.
  elements: Element[]
}

interface Drawing {
  abc: string
  notes: DrawnNote[]
}

// Each drawn note says where it is in the abc.
const findDrawnNotes = (tune: Abcjs.TuneObject | undefined, notes: NotePlace[]): DrawnNote[] => {
  const drawn: any[] = (tune?.lines ?? [])
    .flatMap((line) => line.staff ?? [])
    .flatMap((staff) => staff.voices?.[0] ?? [])
    .filter((each: any) => each.el_type === 'note')
    .sort((a: any, b: any) => a.startChar - b.startChar)

  const found = notes.map((note): DrawnNote => ({ note, elements: [] }))
  const pieces = found
    .flatMap(({ note, elements }) => note.written.map((place) => ({ ...place, elements })))
    .sort((a, b) => a.abcFrom - b.abcFrom)
  let next = 0
  for (const { abcFrom, abcTo, elements } of pieces) {
    while (next < drawn.length && drawn[next].startChar < abcTo) {
      // Between the notes there may be rests that fill a measure.
      if (drawn[next].startChar >= abcFrom) elements.push(...(drawn[next].abselem?.elemset ?? []))
      next++
    }
  }
  return found
}

// The note just before the cursor, which is the last one typed.
const noteAt = (notes: DrawnNote[], cursor: number): DrawnNote | undefined =>
  notes.findLast(({ note }) => note.from < cursor) ?? notes[0]

const keepInSight = (element: Element, cover: HTMLElement) => {
  const { position, top } = getComputedStyle(cover)
  if (position !== 'sticky') return

  const note = element.getBoundingClientRect()
  const covered = cover.getBoundingClientRect()
  // The keyboard of a phone covers the page without making it smaller.
  const view = window.visualViewport
  const bottom = view ? view.offsetTop + view.height : window.innerHeight
  if (note.top >= covered.bottom && note.bottom <= bottom) return
  window.scrollBy({ top: note.top - (parseFloat(top) + covered.height + STAFF_ROOM), behavior: 'instant' })
}

export default function AbcRender({ abc, staffWidth, notes = [], cursor = null, coverRef, onNoteClick }: AbcRenderProps) {
  const t = useMessages()
  const [abcjs, setAbcjs] = useState<typeof Abcjs | null>(null)
  const [warnings, setWarnings] = useState<string[] | null>(null)
  const paper = useRef<HTMLDivElement>(null)
  const drawn = useRef<Drawing | null>(null)

  useEffect(() => {
    let unmounted = false
    import('abcjs').then((module) => {
      // The reader may have left the page while abcjs was loading.
      if (!unmounted) setAbcjs(module)
    })
    return () => {
      unmounted = true
    }
  }, [])

  useEffect(() => {
    if (!abcjs) return
    const isNew = drawn.current?.abc !== abc

    const update = () => {
      if (!paper.current) return
      if (isNew) {
        const [tune] = abcjs.renderAbc(paper.current, abc, {
          // Shrink the score to fit narrow screens instead of cutting it.
          responsive: 'resize',
          staffwidth: staffWidth,
          selectTypes: false,
        })
        drawn.current = { abc, notes: findDrawnNotes(tune, notes) }
        setWarnings(tune?.warnings ?? [])
      }

      paper.current.querySelector('svg')?.setAttribute('aria-label', t.sheetMusic)
      paper.current.querySelectorAll(`.${CURRENT}`).forEach((element) => element.classList.remove(CURRENT))
      if (cursor === null) return
      const elements = noteAt(drawn.current?.notes ?? [], cursor)?.elements ?? []
      elements.forEach((element) => element.classList.add(CURRENT))
      if (elements[0] && coverRef?.current) keepInSight(elements[0], coverRef.current)
    }

    const timer = setTimeout(update, !drawn.current ? 0 : isNew ? TYPING_PAUSE : CURSOR_PAUSE)
    return () => clearTimeout(timer)
  }, [abcjs, abc, staffWidth, notes, cursor, coverRef, t])

  const onClick = (ev: React.MouseEvent) => {
    // Right after typing, the drawing may still be of the text before.
    if (!onNoteClick || drawn.current?.abc !== abc) return
    let nearest: NotePlace | null = null
    let reach = TAP_REACH
    for (const { note, elements } of drawn.current.notes) {
      for (const element of elements) {
        const { left, right, top, bottom } = element.getBoundingClientRect()
        const distance = Math.hypot(
          Math.max(left - ev.clientX, 0, ev.clientX - right),
          Math.max(top - ev.clientY, 0, ev.clientY - bottom)
        )
        if (distance < reach) {
          nearest = note
          reach = distance
        }
      }
    }
    if (nearest) onNoteClick(nearest)
  }

  return (
    <>
      <Box id="warnings" sx={{ mt: 2, whiteSpace: 'pre-line' }}>
        {warnings?.length === 0 ? t.noErrors : warnings?.join('\n')}
      </Box>
      {/* 770px is the natural width of the score, so it never grows past it. */}
      <Box
        sx={{
          maxWidth: 770,
          // Paper is white, also when the screen is dark.
          '@media print': { color: 'common.black' },
          [`& .${CURRENT}, & .${CURRENT} *`]: { fill: (theme) => theme.vars!.palette.primary.main },
          ...(onNoteClick && { '& [data-name="note"], & [data-name="rest"]': { cursor: 'pointer' } }),
        }}
      >
        <div id="paper" ref={paper} onClick={onClick}></div>
      </Box>
    </>
  )
}
