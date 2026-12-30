import React, { useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Menu, MenuItem } from '@mui/material'
import { partName, type Part } from '../song/taikos'
import addTaikoLine, { taikosToAdd } from './addTaikoLine'
import selectText from './selectText'
import useMessages from '../i18n/useMessages'

interface AddTaikoButtonProps {
  kuden: string
  setKuden: (value: string) => void
  inputRef: React.RefObject<HTMLTextAreaElement | null>
}

// Starts the line of a taiko, ready for its hits to be typed. For another one of
// the same, its name is selected first, so that typing replaces it.
export default function AddTaikoButton({ kuden, setKuden, inputRef }: AddTaikoButtonProps) {
  const t = useMessages()
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)

  const add = (part: Part, isNew = false) => {
    // An open menu takes the focus back, and a phone opens the keyboard only
    // during the tap, so the menu has to close first.
    flushSync(() => setAnchor(null))
    const field = inputRef.current
    if (!field) return
    const { text, cursor, player } = addTaikoLine(kuden, field.selectionEnd, part)
    setKuden(text)
    field.value = text
    if (isNew) selectText(field, player.from, player.to)
    else selectText(field, cursor, cursor)
  }

  return (
    <>
      <Button size="small" aria-haspopup="menu" onClick={(ev) => setAnchor(ev.currentTarget)}>
        {t.addTaiko}
      </Button>
      <Menu open={!!anchor} anchorEl={anchor} onClose={() => setAnchor(null)} disableRestoreFocus>
        {taikosToAdd(kuden).flatMap(({ taiko, parts, canAddAnother }) => [
          ...parts.map((part) => (
            <MenuItem key={partName(part)} onClick={() => add(part)}>
              {partName(part)}
            </MenuItem>
          )),
          canAddAnother && (
            <MenuItem key={`another ${taiko.name}`} onClick={() => add({ taiko, player: t.playerName }, true)}>
              {t.anotherTaiko(taiko.name)}
            </MenuItem>
          ),
        ])}
      </Menu>
    </>
  )
}
