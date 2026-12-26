import React, { useEffect } from 'react'
import { Box, TextField } from '@mui/material'
import useMessages from '../i18n/useMessages'

interface KudenInputProps {
  kuden: string
  setKuden: (value: string) => void
  // The position of the cursor, or null when the person is not writing.
  onCursor: (position: number | null) => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
  boxRef: React.Ref<HTMLElement>
}

// A long kuden scrolls inside the field. While it is being written, the field
// stays on screen and the score moves below it.
export default function KudenInput({ kuden, setKuden, onCursor, inputRef, boxRef }: KudenInputProps) {
  const t = useMessages()

  // Not onSelect: React fires it only after a click or a key, and the cursor
  // also moves in other ways, such as from the keyboard of a phone.
  useEffect(() => {
    const report = () => {
      const field = inputRef.current
      if (field && document.activeElement === field) onCursor(field.selectionEnd)
    }
    document.addEventListener('selectionchange', report)
    return () => document.removeEventListener('selectionchange', report)
  }, [inputRef, onCursor])

  return (
    <Box
      ref={boxRef}
      sx={{
        // Room for the label, which is above the border.
        pt: 1,
        mt: -1,
        bgcolor: 'background.default',
        // On a phone lying on its side there is no room for both.
        '@media (min-height: 480px)': {
          '&:focus-within': {
            position: 'sticky',
            // Below the top bar, which is also sticky on narrow screens.
            top: { xs: 56, sm: 64, md: 0 },
            zIndex: 1,
          },
        },
        // Half a line at the end shows that there is more to scroll to.
        '& textarea': { maxHeight: { xs: '5.5lh', md: '10.5lh' }, overflowY: 'auto !important' },
      }}
    >
      <TextField
        id="kuden-input"
        label={t.kuden}
        multiline
        fullWidth
        value={kuden}
        inputRef={inputRef}
        onChange={(ev) => {
          setKuden(ev.target.value)
          onCursor(ev.target.selectionEnd)
        }}
        onFocus={(ev) => onCursor(ev.target.selectionEnd)}
        onBlur={() => onCursor(null)}
      />
    </Box>
  )
}
