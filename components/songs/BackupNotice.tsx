import React from 'react'
import { Alert, Button } from '@mui/material'
import { songsWithoutBackup, type Library } from '../song/library'
import saveBackup from './saveBackup'

interface BackupNoticeProps {
  library: Library
}

// Says when songs exist only in this browser, which can erase them.
export default function BackupNotice({ library }: BackupNoticeProps) {
  if (library.saveFailed) {
    return (
      <Alert severity="error" sx={{ mt: 1 }}>
        The browser could not save your last change. Save a backup now, before you close this page.
        <br />
        <Button color="inherit" size="small" onClick={saveBackup}>
          Save backup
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
          Save backup
        </Button>
      }
    >
      {count === 1 ? '1 song is only in this browser' : `${count} songs are only in this browser`}
    </Alert>
  )
}
