import React from 'react';
import { TextField, Typography } from '@mui/material'

interface KudenInputProps {
  kuden: String
  setKuden: (value: string) => void
}

const KudenInput = (props: KudenInputProps) => {
  const { kuden, setKuden } = props
  return (
    <>
      <TextField
        id="kuden-input"
        label="Kuden"
        multiline
        fullWidth
        value={kuden}
        onChange={(ev) => setKuden(ev.target.value)}
      />
    </>
  )
}

export default KudenInput
