import React, { useState } from 'react'
import { useRouter } from 'next/router'
import { Box, Button, Drawer, IconButton, Typography } from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import { Help } from './Help'
import useExampleSong from './hooks/useExampleSong'

// The help for screens too narrow to show it beside the score. It opens over
// the page, so it takes no room from the score while it is closed.
export default function NoteGuide() {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  const { pathname } = useRouter()
  const { openExample, notice } = useExampleSong()

  return (
    <Box sx={{ display: { md: 'none' } }}>
      <Button color="inherit" variant="outlined" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        Note guide
      </Button>
      <Drawer
        anchor="bottom"
        open={open}
        onClose={close}
        sx={{ display: { md: 'none' } }}
        slotProps={{
          paper: {
            role: 'dialog',
            'aria-modal': true,
            'aria-labelledby': 'note-guide-title',
            // Leaves the title and the start of the kuden in sight above it.
            sx: { maxHeight: 'max(100% - 200px, 60%)', borderRadius: '12px 12px 0 0' },
          },
        }}
      >
        <Box
          sx={{
            position: 'sticky',
            top: 0,
            zIndex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            pl: 2,
            pr: 1,
            bgcolor: 'background.paper',
            // The lighter shade that MUI gives to raised surfaces in the dark.
            backgroundImage: 'var(--Paper-overlay)',
          }}
        >
          <Typography id="note-guide-title" variant="h6" component="h2">
            Note guide
          </Typography>
          <IconButton aria-label="Close note guide" onClick={close}>
            <CloseIcon />
          </IconButton>
        </Box>
        <Box sx={{ px: 2, pb: 2 }}>
          <Help compact />
          {/* Only the editor can show it, and leaving another page could lose a take. */}
          {pathname === '/' && (
            <Button
              variant="contained"
              fullWidth
              onClick={() => {
                close()
                openExample()
              }}
            >
              Open the example song
            </Button>
          )}
        </Box>
      </Drawer>
      {notice}
    </Box>
  )
}
