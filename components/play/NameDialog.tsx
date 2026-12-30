import React, { useState } from 'react'
import { Button, Dialog, DialogActions, DialogContent, DialogTitle, TextField } from '@mui/material'
import { cleanName } from '../song/arrangement'
import useMessages from '../i18n/useMessages'

const MAX_NAME_LENGTH = 40

interface NameDialogProps {
  title: string
  onName: (name: string) => void
  onClose: () => void
}

// Asks for the name of something new in the song.
export default function NameDialog({ title, onName, onClose }: NameDialogProps) {
  const t = useMessages()
  const [text, setText] = useState('')
  const name = cleanName(text)
  return (
    <Dialog open onClose={onClose} fullWidth maxWidth="xs" aria-labelledby="name-dialog-title">
      <form
        onSubmit={(ev) => {
          ev.preventDefault()
          if (name) onName(name)
        }}
      >
        <DialogTitle id="name-dialog-title">{title}</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            variant="standard"
            label={t.playerName}
            value={text}
            onChange={(ev) => setText(ev.target.value)}
            slotProps={{ htmlInput: { maxLength: MAX_NAME_LENGTH, autoComplete: 'off' } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={onClose}>{t.cancel}</Button>
          <Button type="submit" variant="contained" disabled={!name}>
            {t.add}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  )
}
