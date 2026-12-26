import { Dispatch, SetStateAction } from "react"
import { TextField } from "@mui/material"

interface MusicTitleInputProps {
  musicTitle: string
  setMusicTitle: Dispatch<SetStateAction<string>>
}

const MusicTitleInput = (props: MusicTitleInputProps) => {
  const { musicTitle, setMusicTitle } = props
  return (
    <TextField
      id="title-field"
      label="Music Title"
      variant="standard"
      value={musicTitle}
      onChange={(ev) => setMusicTitle(ev.target.value)}
    />
  )
}

export default MusicTitleInput