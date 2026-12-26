import React, { useState } from 'react'
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Snackbar,
  TextField,
} from '@mui/material'
import { songToLink } from './song/shareLink'
import type { Song } from './song/song'

interface ShareButtonProps {
  song: Song
}

// Opens the share sheet of the phone. Without one, copies the link, and if that
// is not allowed either, shows the link to be copied by hand.
export default function ShareButton({ song }: ShareButtonProps) {
  const [message, setMessage] = useState('')
  const [linkToCopy, setLinkToCopy] = useState('')

  const share = async () => {
    const link = songToLink(song, window.location.origin)
    if (!link) {
      setMessage('This score is too long to fit in a link. Try sharing it in two parts.')
      return
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: song.title.trim() || 'Taiko score', url: link })
        return
      } catch (error) {
        // The person closed the share sheet.
        if ((error as Error).name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(link)
      setMessage('Link copied')
    } catch {
      setLinkToCopy(link)
    }
  }

  return (
    <>
      <Button variant="outlined" disabled={!song.kuden.trim()} onClick={share}>
        Share
      </Button>
      <Snackbar
        open={!!message}
        message={message}
        autoHideDuration={6000}
        onClose={() => setMessage('')}
      />
      <Dialog open={!!linkToCopy} onClose={() => setLinkToCopy('')} aria-labelledby="share-link-title">
        <DialogTitle id="share-link-title">Share this score</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>Copy this link and send it.</DialogContentText>
          <TextField
            fullWidth
            value={linkToCopy}
            onFocus={(ev) => ev.target.select()}
            slotProps={{ htmlInput: { readOnly: true, 'aria-label': 'Link' } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLinkToCopy('')}>Close</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
