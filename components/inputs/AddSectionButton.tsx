import React from 'react'
import { Button } from '@mui/material'
import selectText from './selectText'

interface AddSectionButtonProps {
  kuden: string
  setKuden: (value: string) => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
}

const NAME = 'Section'

// Starts a section after the line of the cursor, with its name selected, so
// that typing replaces it.
export default function AddSectionButton({ kuden, setKuden, inputRef }: AddSectionButtonProps) {
  const add = () => {
    const field = inputRef.current
    if (!field) return
    const lineEnd = kuden.indexOf('\n', field.selectionEnd)
    const before = kuden.slice(0, lineEnd === -1 ? undefined : lineEnd).trimEnd()
    const after = lineEnd === -1 ? '' : kuden.slice(lineEnd + 1)
    const start = before ? `${before}\n\n[` : '['
    const text = `${start}${NAME}]\n${after}`
    setKuden(text)
    // Now, not after the next render: a phone opens the keyboard only during the tap.
    field.value = text
    selectText(field, start.length, start.length + NAME.length)
  }

  return (
    <Button size="small" onClick={add}>
      Add section
    </Button>
  )
}
