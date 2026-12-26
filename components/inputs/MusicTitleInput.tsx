import { TextField } from "@mui/material"
import useMessages from "../i18n/useMessages"

interface MusicTitleInputProps {
  musicTitle: string
  setMusicTitle: (value: string) => void
}

const MusicTitleInput = (props: MusicTitleInputProps) => {
  const t = useMessages()
  const { musicTitle, setMusicTitle } = props
  return (
    <TextField
      id="title-field"
      label={t.musicTitle}
      variant="standard"
      // Leaves room for the buttons beside it on phones.
      sx={{ flex: '1 1 80px', maxWidth: 320 }}
      value={musicTitle}
      onChange={(ev) => setMusicTitle(ev.target.value)}
    />
  )
}

export default MusicTitleInput