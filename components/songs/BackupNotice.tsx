import React from 'react'
import { Alert, Button } from '@mui/material'
import { songsWithoutBackup, type Library } from '../song/library'
import saveBackup from './saveBackup'
import useMessages from '../i18n/useMessages'

interface BackupNoticeProps {
  library: Library
}

// Says when songs exist only in this browser, which can erase them.
export default function BackupNotice({ library }: BackupNoticeProps) {
  const t = useMessages()
  if (library.saveFailed) {
    return (
      <Alert severity="error" sx={{ mt: 1 }}>
        {t.saveFailed}
        <br />
        <Button color="inherit" size="small" onClick={saveBackup}>
          {t.saveBackup}
        </Button>
      </Alert>
    )
  }

  const count = songsWithoutBackup(library).length
  if (count === 0) return null
  return (
    <Alert
      severity="info"
      sx={{ mt: 1 }}
      action={
        <Button color="inherit" size="small" onClick={saveBackup}>
          {t.saveBackup}
        </Button>
      }
    >
      {t.onlyInThisBrowser(count)}
    </Alert>
  )
}
