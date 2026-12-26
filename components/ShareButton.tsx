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
import useMessages from './i18n/useMessages'

interface ShareButtonProps {
  song: Song
}

// Opens the share sheet of the phone. Without one, copies the link, and if that
// is not allowed either, shows the link to be copied by hand.
export default function ShareButton({ song }: ShareButtonProps) {
  const t = useMessages()
  const [message, setMessage] = useState('')
  const [linkToCopy, setLinkToCopy] = useState('')

  const share = async () => {
    const link = songToLink(song, window.location.origin)
    if (!link) {
      setMessage(t.tooLongForLink)
      return
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: song.title.trim() || t.taikoScore, url: link })
        return
      } catch (error) {
        // The person closed the share sheet.
        if ((error as Error).name === 'AbortError') return
      }
    }

    try {
      await navigator.clipboard.writeText(link)
      setMessage(t.linkCopied)
    } catch {
      setLinkToCopy(link)
    }
  }

  return (
    <>
      <Button variant="outlined" disabled={!song.kuden.trim()} onClick={share}>
        {t.share}
      </Button>
      <Snackbar
        open={!!message}
        message={message}
        autoHideDuration={6000}
        onClose={() => setMessage('')}
      />
      <Dialog open={!!linkToCopy} onClose={() => setLinkToCopy('')} aria-labelledby="share-link-title">
        <DialogTitle id="share-link-title">{t.shareThisScore}</DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ mb: 2 }}>{t.copyThisLink}</DialogContentText>
          <TextField
            fullWidth
            value={linkToCopy}
            onFocus={(ev) => ev.target.select()}
            slotProps={{ htmlInput: { readOnly: true, 'aria-label': t.link } }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setLinkToCopy('')}>{t.close}</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
