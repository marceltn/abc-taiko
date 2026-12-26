import React, { useState } from 'react'
import { IconButton, ListItemIcon, ListSubheader, Menu, MenuItem } from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import CheckIcon from '@mui/icons-material/Check'
import SettingsIcon from '@mui/icons-material/Settings'
import { chooseLanguage, LANGUAGES } from './i18n/language'
import useMessages, { useLanguage } from './i18n/useMessages'

const modes = ['light', 'dark', 'system'] as const

export default function SettingsButton() {
  const t = useMessages()
  const language = useLanguage()
  const [button, setButton] = useState<HTMLElement | null>(null)
  const { mode, setMode } = useColorScheme()
  const close = () => setButton(null)

  const title = (text: string) => (
    <ListSubheader role="presentation" sx={{ bgcolor: 'transparent', lineHeight: '36px' }}>
      {text}
    </ListSubheader>
  )
  const option = (key: string, name: string, isCurrent: boolean, choose: () => void, lang?: string) => (
    <MenuItem
      key={key}
      lang={lang}
      role="menuitemradio"
      aria-checked={isCurrent}
      selected={isCurrent}
      onClick={() => {
        choose()
        close()
      }}
    >
      <ListItemIcon>{isCurrent && <CheckIcon fontSize="small" />}</ListItemIcon>
      {name}
    </MenuItem>
  )

  return (
    <>
      <IconButton
        color="inherit"
        edge="end"
        aria-label={t.settings}
        aria-haspopup="menu"
        onClick={(ev) => setButton(ev.currentTarget)}
      >
        <SettingsIcon />
      </IconButton>
      <Menu anchorEl={button} open={!!button} onClose={close}>
        {title(t.language)}
        {LANGUAGES.map((each) =>
          option(each.language, each.name, each.language === language, () => chooseLanguage(each.language), each.language)
        )}
        {title(t.appearance)}
        {modes.map((each) => option(each, t.colorModes[each], each === mode, () => setMode(each)))}
      </Menu>
    </>
  )
}
