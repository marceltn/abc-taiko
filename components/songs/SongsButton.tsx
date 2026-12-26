import React, { useState } from 'react'
import { Button } from '@mui/material'
import SongsDialog from './SongsDialog'

export default function SongsButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outlined" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Songs
      </Button>
      <SongsDialog open={open} onClose={() => setOpen(false)} />
    </>
  )
}
