import React, { useState } from 'react'
import { useRouter } from 'next/router'
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Typography,
} from '@mui/material'
import AbcRender from './AbcRender'
import ShareButton from './ShareButton'
import useKudenTranslate from './hooks/useKudenTranslate'
import { readSavedSong, replaceSavedSong } from './song/savedSong'
import type { Song } from './song/song'

interface SharedScoreProps {
  song: Song
}

// Shows a score that someone else wrote. What the reader has saved in this
// browser changes only if they ask to edit a copy, and agree to replace it.
export default function SharedScore({ song }: SharedScoreProps) {
  const router = useRouter()
  const [, abc] = useKudenTranslate(song.kuden, song.title)
  const [asking, setAsking] = useState(false)

  const editCopy = () => {
    replaceSavedSong(song)
    router.push('/')
  }

  const askToEditCopy = () => {
    const saved = readSavedSong()
    const wouldLose =
      (saved.kuden.trim() || saved.title.trim()) &&
      (saved.kuden !== song.kuden || saved.title !== song.title)
    if (wouldLose) setAsking(true)
    else editCopy()
  }

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
          Shared score
        </Typography>
        <Button variant="contained" onClick={askToEditCopy}>
          Edit a copy
        </Button>
        <ShareButton song={song} />
      </Box>
      <AbcRender abc={abc} />
      <Typography variant="h6" component="h2" sx={{ mt: 2 }}>
        Kuden
      </Typography>
      <Typography
        data-testid="shared-kuden"
        sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
      >
        {song.kuden}
      </Typography>

      <Dialog open={asking} onClose={() => setAsking(false)} aria-labelledby="replace-title">
        <DialogTitle id="replace-title">Replace your score?</DialogTitle>
        <DialogContent>
          <DialogContentText>
            You already have a score in this browser. Editing this one replaces it, and that cannot be
            undone. To keep yours, open it and share it with yourself first.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap' }}>
          <Button onClick={() => router.push('/')}>Open mine</Button>
          <Button color="error" onClick={editCopy}>
            Replace mine
          </Button>
          <Button autoFocus onClick={() => setAsking(false)}>
            Cancel
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
