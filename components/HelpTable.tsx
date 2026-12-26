import React from 'react'
import Image from 'next/image';
import { Box } from '@mui/material';

export type HelpTableItem = {
  note?: string,
  noteUrl: string,
  noteAlt: string,
  kuden: string,
}

interface HelpTableProps {
  title: string,
  dict: Array<HelpTableItem>
  // One short row per note, to fit them all on a phone screen.
  compact?: boolean
}

const HelpTable = (props: HelpTableProps) => {
  const { dict, compact } = props
  const size = compact ? '36px' : '100px'

  return (
    <Box
      sx={compact ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))' } : undefined}
    >
      {dict.map((item: HelpTableItem) => (
        <Box
          key={item.kuden}
          sx={compact ? { display: 'flex', flexDirection: 'row-reverse', justifyContent: 'flex-end', alignItems: 'center', gap: 2 } : undefined}
        >
          {item.kuden}
          <Box
            sx={[
              { position: 'relative', width: size, height: size, flexShrink: 0 },
              // The pictures are black on a transparent background.
              (theme) => theme.applyStyles('dark', { filter: 'invert(1)' }),
            ]}
          >
            <Image
              src={item.noteUrl}
              alt={item.noteAlt}
              fill
              sizes={size}
              style={{ objectFit: 'contain' }}
            />
          </Box>
        </Box>
      ))}
    </Box>
  )
}

export default HelpTable
