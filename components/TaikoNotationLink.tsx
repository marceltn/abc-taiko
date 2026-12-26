import { Typography } from '@mui/material'
import useMessages from './i18n/useMessages'

const TaikoNotationLink = () => {
  const t = useMessages()
  return (
    <Typography component="div">
      <h3><a target="blank" href="http://taikosource.com/song-database/taiko-notation-a-work-in-progress/">{t.taikoNotation}</a></h3>
    </Typography>
  )
}

export default TaikoNotationLink