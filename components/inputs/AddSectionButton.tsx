import React from 'react'
import { Button } from '@mui/material'
import selectText from './selectText'
import useMessages from '../i18n/useMessages'

interface AddSectionButtonProps {
  kuden: string
  setKuden: (value: string) => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
}

// Starts a section after the line of the cursor, with its name selected, so
// that typing replaces it.
export default function AddSectionButton({ kuden, setKuden, inputRef }: AddSectionButtonProps) {
  const t = useMessages()
  const add = () => {
    const field = inputRef.current
    if (!field) return
    const lineEnd = kuden.indexOf('\n', field.selectionEnd)
    const before = kuden.slice(0, lineEnd === -1 ? undefined : lineEnd).trimEnd()
    const after = lineEnd === -1 ? '' : kuden.slice(lineEnd + 1)
    const name = t.sectionName
    const start = before ? `${before}\n\n[` : '['
    const text = `${start}${name}]\n${after}`
    setKuden(text)
    // Now, not after the next render: a phone opens the keyboard only during the tap.
    field.value = text
    selectText(field, start.length, start.length + name.length)
  }

  return (
    <Button size="small" onClick={add}>
      {t.addSection}
    </Button>
  )
}
