import React, { useState } from 'react'
import { Button } from '@mui/material'
import SongsDialog from './SongsDialog'
import useMessages from '../i18n/useMessages'

export default function SongsButton() {
  const t = useMessages()
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outlined" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t.songs}
      </Button>
      <SongsDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
