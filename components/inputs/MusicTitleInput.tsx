import { TextField } from "@mui/material"

interface MusicTitleInputProps {
  musicTitle: string
  setMusicTitle: (value: string) => void
}

const MusicTitleInput = (props: MusicTitleInputProps) => {
  const { musicTitle, setMusicTitle } = props
  return (
    <TextField
      id="title-field"
      label="Music Title"
      variant="standard"
      // Leaves room for the buttons beside it on phones.
      sx={{ flex: '1 1 120px', maxWidth: 320 }}
      value={musicTitle}
      onChange={(ev) => setMusicTitle(ev.target.value)}
    />
  )
}

export default MusicTitleInput