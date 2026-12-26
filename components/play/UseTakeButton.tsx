import React, { useState } from 'react'
import { useRouter } from 'next/router'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import useLibrary from '../hooks/useLibrary'
import { addSong, currentSong, updateCurrentSong } from '../song/library'
import addToKuden from './addToKuden'

// Hands the take to the editor. A kuden already written there is never
// replaced: the take goes after it or becomes a song of its own.
export default function UseTakeButton({ kuden }: { kuden: string }) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const { kuden: written } = currentSong(useLibrary())

  const addToOpenSong = () => {
    updateCurrentSong({ kuden: addToKuden(written, kuden) })
    router.push('/')
  }
  const makeNewSong = () => {
    addSong({ title: '', kuden })
    router.push('/')
  }

  return (
    <>
      <Button variant="contained" onClick={() => (written.trim() ? setAsking(true) : addToOpenSong())}>
        Use in the editor
      </Button>
      <Dialog open={asking} onClose={() => setAsking(false)} aria-labelledby="use-take-title">
        <DialogTitle id="use-take-title">The editor is not empty</DialogTitle>
        <DialogContent>
          <DialogContentText>Add this take to the end of the open song, or make it a new song?</DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setAsking(false)}>Cancel</Button>
          <Button onClick={makeNewSong}>New song</Button>
          <Button variant="contained" onClick={addToOpenSong}>
            Add to the end
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
