import React, { memo, useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import { SKIN_RADIUS, strokeAt, strokeKeys } from './strokes'
import type { Stroke } from './takeToKuden'

interface TaikoPadProps {
  onHit: (stroke: Stroke, timeStamp: number) => void
  // Phones allow sound when a finger is lifted, not when it lands.
  onRelease: () => void
}

const RADIUS = 100
const SKIN = RADIUS * SKIN_RADIUS

const halfDisc = (radius: number, side: 'left' | 'right') =>
  `M0 ${-radius} A${radius} ${radius} 0 0 ${side === 'left' ? 0 : 1} 0 ${radius} Z`

// The rim comes first, so that the skin is drawn over it.
const zones: { stroke: Stroke; path: string; fill: string }[] = [
  { stroke: 'ran', path: halfDisc(RADIUS, 'left'), fill: '#6d3b22' },
  { stroke: 'can', path: halfDisc(RADIUS, 'right'), fill: '#84492b' },
  { stroke: 'kon', path: halfDisc(SKIN, 'left'), fill: '#efe0c2' },
  { stroke: 'don', path: halfDisc(SKIN, 'right'), fill: '#f8edd6' },
]

const labels: { stroke: Stroke; name: string; keyName: string; x: number; fill: string }[] = [
  { stroke: 'ran', name: 'Ran', keyName: 'D', x: -83, fill: '#fff' },
  { stroke: 'kon', name: 'Kon', keyName: 'F', x: -33, fill: '#3b2415' },
  { stroke: 'don', name: 'Don', keyName: 'J', x: 33, fill: '#3b2415' },
  { stroke: 'can', name: 'Can', keyName: 'K', x: 83, fill: '#fff' },
]

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || target.matches('textarea, select, input:not([type="range"])'))

function TaikoPad({ onHit, onRelease }: TaikoPadProps) {
  const stage = useRef<HTMLDivElement>(null)
  const drum = useRef<SVGSVGElement>(null)

  useEffect(() => {
    const element = stage.current!

    const play = (stroke: Stroke, timeStamp: number) => {
      onHit(stroke, timeStamp)
      drum.current
        ?.querySelector(`path[data-stroke="${stroke}"]`)
        ?.animate([{ fill: '#ff9d3c' }, {}], { duration: 180, easing: 'ease-out' })
    }

    // Each finger is a pointer of its own, so two thumbs can land together.
    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return
      const box = drum.current!.getBoundingClientRect()
      const x = event.clientX - (box.left + box.width / 2)
      const y = event.clientY - (box.top + box.height / 2)
      play(strokeAt(x, y, box.width / 2), event.timeStamp)
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const stroke = strokeKeys[event.code]
      if (!stroke || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return
      if (isTyping(event.target)) return
      play(stroke, event.timeStamp)
    }

    // Stops the zoom, the magnifier and the text selection of quick taps in
    // Safari. React cannot cancel this event, because it listens passively.
    const onTouchStart = (event: TouchEvent) => event.preventDefault()

    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointerup', onRelease)
    element.addEventListener('touchstart', onTouchStart, { passive: false })
    window.addEventListener('keydown', onKeyDown)
    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointerup', onRelease)
      element.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [onHit, onRelease])

  return (
    <Box
      ref={stage}
      data-testid="taiko"
      sx={{
        display: 'flex',
        justifyContent: 'center',
        py: 1,
        cursor: 'pointer',
        touchAction: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <Box
        component="svg"
        ref={drum}
        viewBox={`${-RADIUS} ${-RADIUS} ${RADIUS * 2} ${RADIUS * 2}`}
        role="img"
        aria-label="Taiko: Kon on the left and Don on the right of the skin, Ran on the left and Can on the right of the rim"
        // Leaves room for the bar and the controls above it on any screen.
        sx={{ display: 'block', width: 'clamp(150px, 100svh - 270px, 420px)', maxWidth: '100%' }}
      >
        {zones.map(({ stroke, path, fill }) => (
          <path key={stroke} data-stroke={stroke} d={path} fill={fill} />
        ))}
        <line y1={-RADIUS} y2={RADIUS} stroke="#3b2415" strokeWidth="1" strokeDasharray="3 3" />
        {labels.map(({ stroke, name, keyName, x, fill }) => (
          <text key={stroke} x={x} textAnchor="middle" fill={fill} fontSize="13" fontWeight="700">
            {name}
            <Box
              component="tspan"
              x={x}
              dy="14"
              sx={{ fontSize: 10, fontWeight: 400, '@media (hover: none)': { display: 'none' } }}
            >
              {`key ${keyName}`}
            </Box>
          </text>
        ))}
      </Box>
    </Box>
  )
}

// The beat changes the page around it several times a second. The drum stays
// as it is.
export default memo(TaikoPad)
