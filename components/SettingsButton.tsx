import React, { useState } from 'react'
import { IconButton, ListItemIcon, ListSubheader, Menu, MenuItem } from '@mui/material'
import { useColorScheme } from '@mui/material/styles'
import CheckIcon from '@mui/icons-material/Check'
import SettingsIcon from '@mui/icons-material/Settings'

const modes = [
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
  { mode: 'system', label: 'Same as device' },
] as const

export default function SettingsButton() {
  const [button, setButton] = useState<HTMLElement | null>(null)
  const { mode: current, setMode } = useColorScheme()
  const close = () => setButton(null)

  return (
    <>
      <IconButton
        color="inherit"
        edge="end"
        aria-label="Settings"
        aria-haspopup="menu"
        onClick={(ev) => setButton(ev.currentTarget)}
      >
        <SettingsIcon />
      </IconButton>
      <Menu anchorEl={button} open={!!button} onClose={close}>
        <ListSubheader role="presentation" sx={{ bgcolor: 'transparent', lineHeight: '36px' }}>
          Appearance
        </ListSubheader>
        {modes.map(({ mode, label }) => (
          <MenuItem
            key={mode}
            role="menuitemradio"
            aria-checked={mode === current}
            selected={mode === current}
            onClick={() => {
              setMode(mode)
              close()
            }}
          >
            <ListItemIcon>{mode === current && <CheckIcon fontSize="small" />}</ListItemIcon>
            {label}
          </MenuItem>
        ))}
      </Menu>
    </>
  )
}
