import React from 'react'
import { Button } from '@mui/material'
import useExampleSong from '../hooks/useExampleSong'

export default function ExampleButton() {
  const { openExample, notice } = useExampleSong()
  return (
    <>
      <Button size="small" onClick={openExample}>
        Example song
      </Button>
      {notice}
    </>
  )
}
