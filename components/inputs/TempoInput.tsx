import { TextField } from '@mui/material'

interface TempoInputProps {
  tempo?: number
  setTempo: (value: number | undefined) => void
}

// Optional: without a tempo, the score shows none.
export default function TempoInput({ tempo, setTempo }: TempoInputProps) {
  return (
    <TextField
      id="tempo-field"
      label="Tempo"
      variant="standard"
      // Narrow enough for one line with the title and the buttons on phones.
      sx={{ width: { xs: 48, sm: 72 } }}
      value={tempo ?? ''}
      onChange={(ev) => setTempo(Number(ev.target.value.replace(/\D/g, '').slice(0, 3)) || undefined)}
      slotProps={{
        inputLabel: { shrink: true },
        htmlInput: { inputMode: 'numeric', autoComplete: 'off', placeholder: '♩ =' },
      }}
    />
  )
}
