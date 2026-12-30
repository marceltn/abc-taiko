import React, { useState } from 'react'
import { Box, TextField } from '@mui/material'
import { taikosToAdd } from '../inputs/addTaikoLine'
import type { Arrangement } from '../song/arrangement'
import { TAIKOS, partInKuden, partName, uniqueParts, type Part, type Taiko } from '../song/taikos'
import NameDialog from './NameDialog'
import useMessages from '../i18n/useMessages'

export interface Place {
  part: Part
  // null is the whole song: a take goes after its end.
  section: number | null
  // Measures of the section, from 0. The one at `to` is outside. null goes on
  // until the person stops.
  from: number
  to: number | null
}

interface PlaceChooserProps {
  kuden: string
  arrangement: Arrangement
  place: Place
  disabled: boolean
  onPlace: (place: Place) => void
  onNewSection: (name: string) => void
}

const NEW = 'new'
const WHOLE = 'whole'
const OPEN = 'open'

interface ChoiceProps {
  label: string
  value: string | number
  disabled: boolean
  options: [value: string | number, name: string][]
  onChoice: (value: string) => void
}

// The list of the phone itself, which is easy to use with a thumb.
const Choice = ({ label, value, disabled, options, onChoice }: ChoiceProps) => (
  <TextField
    select
    size="small"
    label={label}
    value={value}
    disabled={disabled}
    onChange={(ev) => onChoice(ev.target.value)}
    // Safari lets a long name out of its box, which makes the page wider.
    sx={{ flex: 1, minWidth: 0, '& select': { overflow: 'hidden', textOverflow: 'ellipsis' } }}
    slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
  >
    {options.map(([value, name]) => (
      <option key={value} value={value}>
        {name}
      </option>
    ))}
  </TextField>
)

// Which taiko the drum is, and which part of the song to hear or record.
export default function PlaceChooser({ kuden, arrangement, place, disabled, onPlace, onNewSection }: PlaceChooserProps) {
  const t = useMessages()
  const [naming, setNaming] = useState<'section' | Taiko | null>(null)
  const { sections } = arrangement
  const { part, section, from, to } = place

  // The chosen taiko may have nothing written yet.
  const taikos = taikosToAdd(kuden).map(({ taiko, parts, canAddAnother }) => ({
    taiko,
    parts: uniqueParts(taiko === part.taiko ? [...parts, part] : parts),
    canAddAnother: canAddAnother || taiko === part.taiko,
  }))
  const parts = taikos.flatMap(({ parts }) => parts)

  const chooseTaiko = (value: string) => {
    if (value.startsWith(NEW)) setNaming(TAIKOS[Number(value.slice(NEW.length))])
    else onPlace({ ...place, part: parts.find((each) => partInKuden(each) === value)! })
  }

  const chooseSection = (value: string) => {
    if (value === NEW) setNaming('section')
    else if (value === WHOLE) onPlace({ part, section: null, from: 0, to: null })
    else onPlace({ part, section: Number(value), from: 0, to: sections[Number(value)].measures || null })
  }

  const nameOf = (name: string) => name || (sections.length > 1 ? t.songStart : t.chooseMeasures)
  // The start of a song with sections is often empty.
  const shown = sections.flatMap(({ name, measures }, i): [number, string][] =>
    i === section || name || measures > 0 ? [[i, nameOf(name)]] : []
  )

  const chosen = section === null ? null : sections[section]
  const range = (first: number, end: number) => Array.from({ length: Math.max(0, end - first) }, (_, i) => first + i)

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5 }}>
      <Box sx={{ display: 'flex', gap: 1 }}>
        <Choice
          label={t.whichTaiko}
          value={partInKuden(part)}
          disabled={disabled}
          onChoice={chooseTaiko}
          options={taikos.flatMap(({ taiko, parts, canAddAnother }, i): [string, string][] => [
            ...parts.map((each): [string, string] => [partInKuden(each), partName(each)]),
            ...(canAddAnother ? [[`${NEW}${i}`, `+ ${t.anotherTaiko(taiko.name)}`] as [string, string]] : []),
          ])}
        />
        <Choice
          label={t.passage}
          value={section ?? WHOLE}
          disabled={disabled}
          onChoice={chooseSection}
          options={[[WHOLE, t.wholeSong], ...shown, [NEW, `+ ${t.newSection}`]]}
        />
      </Box>
      {chosen && chosen.measures > 0 && (
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Choice
            label={t.fromMeasure}
            value={from}
            disabled={disabled}
            onChoice={(value) => {
              const next = Number(value)
              const end = to !== null && to > next ? to : chosen.measures
              onPlace({ ...place, from: next, to: next < chosen.measures ? end : null })
            }}
            options={[
              ...range(0, chosen.measures).map((i): [number, string] => [i, String(chosen.start + i + 1)]),
              [chosen.measures, t.afterMeasure(chosen.start + chosen.measures)],
            ]}
          />
          <Choice
            label={t.toMeasure}
            value={to ?? OPEN}
            disabled={disabled}
            onChoice={(value) => onPlace({ ...place, to: value === OPEN ? null : Number(value) })}
            options={[
              ...range(from + 1, chosen.measures + 1).map((i): [number, string] => [i, String(chosen.start + i)]),
              [OPEN, t.untilIStop],
            ]}
          />
        </Box>
      )}
      {naming && (
        <NameDialog
          title={naming === 'section' ? t.newSection : t.anotherTaiko(naming.name)}
          onClose={() => setNaming(null)}
          onName={(name) => {
            setNaming(null)
            if (naming === 'section') onNewSection(name)
            else onPlace({ ...place, part: { taiko: naming, player: name } })
          }}
        />
      )}
    </Box>
  )
}
