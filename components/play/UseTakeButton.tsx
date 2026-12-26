import React, { useState } from 'react'
import { useRouter } from 'next/router'
import { Button, Dialog, DialogActions, DialogContent, DialogContentText, DialogTitle } from '@mui/material'
import useLibrary from '../hooks/useLibrary'
import { addSong, currentSong, updateCurrentSong } from '../song/library'
import addToKuden from './addToKuden'

// Hands the take to the editor. A kuden already written there is never
// replaced: the take goes after it or becomes a song of its own.
export default function UseTakeButton({ kuden, bpm }: { kuden: string; bpm: number }) {
  const router = useRouter()
  const [asking, setAsking] = useState(false)
  const { kuden: written, tempo } = currentSong(useLibrary())

  const addToOpenSong = () => {
    // The tempo of a take is only right for a song that has none.
    updateCurrentSong({ kuden: addToKuden(written, kuden), ...(!written.trim() && !tempo && { tempo: bpm }) })
    router.push('/')
  }
  const makeNewSong = () => {
    addSong({ title: '', kuden, tempo: bpm })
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
