import React from 'react'
import { Box, Typography } from '@mui/material'
import { TAIKOS } from './song/taikos'
import useMessages from './i18n/useMessages'

const Sample = ({ children }: { children: string }) => (
  <Box
    component="pre"
    sx={{ my: 1, p: 1, borderRadius: 1, bgcolor: 'action.hover', fontSize: 14, whiteSpace: 'pre-wrap' }}
  >
    {children}
  </Box>
)

// What the kuden can say besides single notes.
export default function HelpWriting() {
  const t = useMessages()
  const names = t.exampleSections
  const sections = `[${names['Part A']}]\ndon don doko don\n[${t.partB}]\nkon kon kon kon`

  const taikos = 'okedo: don doko don don\nshime: doko doko doko don'

  return (
    <Box sx={{ my: 2 }}>
      <Typography variant="h6" component="h3">
        {t.sections}
      </Typography>
      <Typography variant="body2">
        {t.sectionsHowTo}
      </Typography>
      <Sample>{sections}</Sample>
      <Typography variant="body2">
        {t.sectionsResult}
      </Typography>

      <Typography variant="h6" component="h3" sx={{ mt: 2 }}>
        {t.taikos}
      </Typography>
      <Typography variant="body2">
        {t.taikosHowTo}
      </Typography>
      <Sample>{taikos}</Sample>
      <Typography variant="body2">
        {t.taikosResult(TAIKOS.map(({ name }) => name).join(', '))}
      </Typography>

      <Typography variant="h6" component="h3" sx={{ mt: 2 }}>
        {t.dots}
      </Typography>
      <Typography variant="body2">
        {t.dotsHowTo}
      </Typography>

      <Typography variant="h6" component="h3" sx={{ mt: 2 }}>
        {t.moreRests}
      </Typography>
      <Typography variant="body2">
        {t.moreRestsHowTo}
      </Typography>
    </Box>
  )
}
