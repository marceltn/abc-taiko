import React from 'react'
import { Box, Typography } from '@mui/material'

const SECTIONS = `[Part A]
don don doko don
[Part B]
kon kon kon kon`

// What the kuden can say besides single notes.
export default function HelpWriting() {
  return (
    <Box sx={{ my: 2 }}>
      <Typography variant="h6" component="h3">
        Sections
      </Typography>
      <Typography variant="body2">
        To name a part of the song, start a line with the name in brackets, or use Add section:
      </Typography>
      <Box
        component="pre"
        sx={{ my: 1, p: 1, borderRadius: 1, bgcolor: 'action.hover', fontSize: 14, whiteSpace: 'pre-wrap' }}
      >
        {SECTIONS}
      </Box>
      <Typography variant="body2">
        Any name works. It goes above the score, and the part starts on a new line. If the measure before it
        is not full, rests fill it.
      </Typography>

      <Typography variant="h6" component="h3" sx={{ mt: 2 }}>
        Dots
      </Typography>
      <Typography variant="body2">
        A dot makes the note before it half as long again: Don. lasts one and a half beats.
      </Typography>

      <Typography variant="h6" component="h3" sx={{ mt: 2 }}>
        More rests
      </Typography>
      <Typography variant="body2">
        x2, x3 and x4 are rests of 2, 3 and 4 beats. x and x1 are the same as m, x/ is the same as su, and
        x// is the same as s.
      </Typography>
    </Box>
  )
}
