import MuiLink from '@mui/material/Link'
import Typography from '@mui/material/Typography'
import useMessages from './i18n/useMessages'

const KudenSourceLink = () => {
  const { kudenSource } = useMessages()
  return (
    <Typography align="center" sx={{ my: 2 }}>
      <MuiLink target="_blank" rel="noopener" href={kudenSource.url}>{kudenSource.text}</MuiLink>
    </Typography>
  )
}

export default KudenSourceLink
