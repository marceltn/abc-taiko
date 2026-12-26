import * as React from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { NextPage } from 'next'
import Head from 'next/head'
import NextLink from 'next/link'
import { Alert, Box, Button, Container, Link, Slider, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import AbcRender from '@/components/AbcRender'
import useKudenTranslate from '@/components/hooks/useKudenTranslate'
import TaikoPad from '@/components/play/TaikoPad'
import UseTakeButton from '@/components/play/UseTakeButton'
import takeToKuden, { BEATS_PER_MEASURE, type StepsPerBeat } from '@/components/play/takeToKuden'
import useTake, { type Take } from '@/components/play/useTake'

const hits = (count: number) => `${count} ${count === 1 ? 'hit' : 'hits'}`

const Play: NextPage = () => {
  const [bpm, setBpm] = useState(80)
  const [stepsPerBeat, setStepsPerBeat] = useState<StepsPerBeat>(2)
  // Every take is kept, so undo and redo only move between them. 0 is no take.
  const [takes, setTakes] = useState<Take[]>([])
  const [takeNumber, setTakeNumber] = useState(0)
  const [wasEmpty, setWasEmpty] = useState(false)
  const controls = useRef<HTMLDivElement>(null)

  const onTake = useCallback((take: Take) => {
    // Hits of the count-in alone do not make a take.
    const isEmpty = takeToKuden(take.hits, { bpm: take.bpm, stepsPerBeat: 4 }).written === 0
    setWasEmpty(isEmpty)
    if (isEmpty) return
    setTakes([...takes.slice(0, takeNumber), take])
    setTakeNumber(takeNumber + 1)
  }, [takes, takeNumber])

  const { beat, hitCount, start, stop, hit, unlockSound } = useTake(onTake)
  const isRecording = beat !== null

  const take = takes[takeNumber - 1]
  // Worked out again from the hits when the rounding changes, with no need to
  // play again.
  const result = useMemo(
    () => take && takeToKuden(take.hits, { bpm: take.bpm, stepsPerBeat }),
    [take, stepsPerBeat]
  )

  const { abc, staffWidth } = useKudenTranslate(result?.kuden ?? '')

  const record = () => {
    setWasEmpty(false)
    controls.current?.scrollIntoView({ block: 'start' })
    start(bpm)
  }

  let status = 'Four clicks, then play.'
  if (isRecording) status = beat < 0 ? 'Get ready' : `Recording, ${hits(hitCount)}`
  else if (wasEmpty) status = 'No hits after the four clicks. Try again.'
  else if (result) status = 'Take ready. The score is below the drum.'

  return (
    <Container maxWidth="sm" sx={{ touchAction: 'manipulation', pb: 4 }}>
      <Head>
        <title>Play the taiko</title>
      </Head>
      <Box ref={controls} sx={{ pt: 1, scrollMarginTop: '64px' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
          <Typography id="tempo-label" variant="body2" sx={{ whiteSpace: 'nowrap', minWidth: 62 }}>
            {bpm} bpm
          </Typography>
          <Slider
            aria-label="Tempo"
            value={bpm}
            min={40}
            max={180}
            step={5}
            disabled={isRecording}
            onChange={(_, value) => setBpm(value as number)}
          />
          <ToggleButtonGroup
            exclusive
            size="small"
            aria-label="Shortest note"
            value={stepsPerBeat}
            disabled={isRecording}
            onChange={(_, value: StepsPerBeat | null) => value && setStepsPerBeat(value)}
          >
            <ToggleButton value={2} aria-label="Eighths">1/8</ToggleButton>
            <ToggleButton value={4} aria-label="Sixteenths">1/16</ToggleButton>
          </ToggleButtonGroup>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mt: 0.5 }}>
          <Button
            variant="contained"
            color={isRecording ? 'error' : 'primary'}
            onClick={isRecording ? stop : record}
            sx={{ minWidth: 88 }}
          >
            {isRecording ? 'Stop' : 'Start'}
          </Button>
          {/* For those who play with the sound off. */}
          <Box data-testid="beat" data-beat={beat ?? ''} aria-hidden sx={{ display: 'flex', gap: 1 }}>
            {Array.from({ length: BEATS_PER_MEASURE }, (_, i) => {
              const isOn = isRecording && (beat + BEATS_PER_MEASURE) % BEATS_PER_MEASURE === i
              const color = beat !== null && beat < 0 ? 'warning.main' : 'error.main'
              return (
                <Box
                  key={i}
                  sx={[
                    { width: 18, height: 18, borderRadius: '50%', bgcolor: isOn ? color : 'grey.300' },
                    !isOn && ((theme) => theme.applyStyles('dark', { bgcolor: 'grey.700' })),
                  ]}
                />
              )
            })}
          </Box>
          <Typography variant="body2" role="status" sx={{ flex: 1, minHeight: 40, display: 'flex', alignItems: 'center' }}>
            {status}
          </Typography>
        </Box>
      </Box>

      <TaikoPad onHit={hit} onRelease={unlockSound} />

      {/* Stays in place but hidden while recording, so that nothing moves and
          no score is drawn under the player's hands. */}
      {result && (
        <Box component="section" aria-label="Take" sx={{ mt: 2, visibility: isRecording ? 'hidden' : 'visible' }}>
          {result.dropped > 0 && (
            <Alert severity="warning" sx={{ mb: 1 }}>
              {hits(result.dropped)} left out for being too close to another one. Kuden cannot show both hands at once.
              {stepsPerBeat === 2 && ' If they were fast notes, choose 1/16.'}
            </Alert>
          )}
          {result.doubtful > 0 && (
            <Alert severity="info" sx={{ mb: 1 }}>
              {hits(result.doubtful)} of {result.written} fell almost halfway between two places, so check the rhythm.
              A slower tempo helps.
            </Alert>
          )}
          <Typography data-testid="take-kuden" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
            {result.kuden}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 1 }}>
            <UseTakeButton kuden={result.kuden} bpm={take.bpm} />
            <Button variant="outlined" onClick={record}>
              Play again
            </Button>
          </Box>
          <AbcRender abc={abc} staffWidth={staffWidth} />
        </Box>
      )}
      {takes.length > 0 && (
        <Box sx={{ display: 'flex', gap: 1, visibility: isRecording ? 'hidden' : 'visible' }}>
          <Button disabled={takeNumber === 0} onClick={() => setTakeNumber(takeNumber - 1)}>
            Undo take
          </Button>
          <Button disabled={takeNumber === takes.length} onClick={() => setTakeNumber(takeNumber + 1)}>
            Redo take
          </Button>
        </Box>
      )}

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        Tap the drum to try it before you start. Bluetooth headphones delay the clicks, so play with the speaker or a cable.{' '}
        <Link component={NextLink} href="/">
          Back to the editor
        </Link>
      </Typography>
    </Container>
  )
}

export default Play
