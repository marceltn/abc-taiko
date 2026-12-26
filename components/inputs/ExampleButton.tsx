import React from 'react'
import { Button } from '@mui/material'
import useMessages from '../i18n/useMessages'
import useExampleSong from '../hooks/useExampleSong'

export default function ExampleButton() {
  const t = useMessages()
  const { openExample, notice } = useExampleSong()
  return (
    <>
      <Button size="small" onClick={openExample}>
        {t.exampleSong}
      </Button>
      {notice}
    </>
  )
}
