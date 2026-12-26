import React, { useState } from 'react'
import { Button, Snackbar } from '@mui/material'
import { addSong, currentSong, openSong, readLibrary } from '../song/library'
import { exampleSongIn, isExampleSong } from '../song/exampleSong'
import useMessages from '../i18n/useMessages'

// Opens the example as a song of its own, so it never replaces what is being
// written. The notice, to be put on the page, leads back to that song.
export default function useExampleSong() {
  const t = useMessages()
  const [previousId, setPreviousId] = useState<string | null>(null)

  const openExample = () => {
    const library = readLibrary()
    const song = currentSong(library)
    const isWritten = !!(song.title.trim() || song.kuden.trim()) && !isExampleSong(song)
    // A field still being written would scroll the page to the end of the example.
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    addSong(exampleSongIn(t))
    setPreviousId(isWritten ? library.currentId : null)
  }

  const goBack = () => {
    openSong(previousId)
    setPreviousId(null)
  }

  const notice = (
    <Snackbar
      open={previousId !== null}
      message={t.songKept}
      autoHideDuration={15_000}
      onClose={(_, reason) => reason !== 'clickaway' && setPreviousId(null)}
      action={
        <Button color="inherit" size="small" onClick={goBack}>
          {t.backToMySong}
        </Button>
      }
    />
  )

  return { openExample, notice }
}
