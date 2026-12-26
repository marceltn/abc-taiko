import React from 'react'
import { useRouter } from 'next/router'
import { Box, Button, Typography } from '@mui/material'
import AbcRender from './AbcRender'
import ShareButton from './ShareButton'
import useKudenTranslate from './hooks/useKudenTranslate'
import { addSong } from './song/library'
import type { Song } from './song/song'
import useMessages from './i18n/useMessages'

interface SharedScoreProps {
  song: Song
}

// Shows a score that someone else wrote. It enters the songs of the reader only
// if they ask to edit a copy, and never replaces one of them.
export default function SharedScore({ song }: SharedScoreProps) {
  const t = useMessages()
  const router = useRouter()
  const { abc, staffWidth } = useKudenTranslate(song.kuden, song.title, song.tempo)

  const editCopy = () => {
    addSong(song)
    router.push('/')
  }

  return (
    <>
      <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 2 }}>
        <Typography variant="h6" component="h1" sx={{ flexGrow: 1 }}>
          {t.sharedScore}
        </Typography>
        <Button variant="contained" onClick={editCopy}>
          {t.editCopy}
        </Button>
        <ShareButton song={song} />
      </Box>
      <AbcRender abc={abc} staffWidth={staffWidth} />
      <Typography variant="h6" component="h2" sx={{ mt: 2 }}>
        {t.kuden}
      </Typography>
      <Typography
        data-testid="shared-kuden"
        sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}
      >
        {song.kuden}
      </Typography>
    </>
  )
}
