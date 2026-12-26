import { useMemo } from 'react'
import { useMediaQuery, useTheme } from '@mui/material'
import { translateKuden } from './kudenToAbc'

export default function useKudenTranslate(kuden: string, title = '', tempo?: number) {
  // Two measures in a line on phones, so that the notes are large enough to read.
  const narrow = useMediaQuery(useTheme().breakpoints.down('sm'))
  return useMemo(
    () => ({
      ...translateKuden(kuden, title, tempo, { measuresPerLine: narrow ? 2 : 4, numbered: true }),
      staffWidth: narrow ? 370 : 740,
    }),
    [kuden, title, tempo, narrow]
  )
}
