import React, { useState } from 'react'
import { useRouter } from 'next/router'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import { storageKey } from '../hooks/useStorage'
import addToKuden from './addToKuden'

const KUDEN_KEY = storageKey('kuden')

// Hands the take to the editor, which reads the same stored kuden. Never
// replaces a kuden without asking.
export default function UseTakeButton({ kuden }: { kuden: string }) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)

  const readSong = () => window.localStorage.getItem(KUDEN_KEY) ?? ''
  const openEditorWith = (song: string) => {
    window.localStorage.setItem(KUDEN_KEY, song)
    router.push('/')
  }

  return (
    <>
      <Button
        variant="contained"
        onClick={() => (readSong().trim() ? setAsking(true) : openEditorWith(kuden))}
      >
        Use in the editor
      </Button>
      <Dialog open={asking} onClose={() => setAsking(false)} aria-labelledby="use-take-title">
        <DialogTitle id="use-take-title">The editor is not empty</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Add this take after it, or replace it? Replacing deletes what is written there.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAsking(false)}>Cancel</Button>
          <Button color="error" onClick={() => openEditorWith(kuden)}>
            Replace
          </Button>
          <Button variant="contained" onClick={() => openEditorWith(addToKuden(readSong(), kuden))}>
            Add to the end
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
