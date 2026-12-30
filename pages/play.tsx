import * as React from 'react'
import { useMemo, useRef, useState } from 'react'
import type { NextPage } from 'next'
import Head from 'next/head'
import NextLink from 'next/link'
import { Alert, Box, Button, Container, Link, Slider, ToggleButton, ToggleButtonGroup, Typography } from '@mui/material'
import AbcRender from '@/components/AbcRender'
import useKudenTranslate from '@/components/hooks/useKudenTranslate'
import TaikoPad from '@/components/play/TaikoPad'
import PlaceChooser, { type Place } from '@/components/play/PlaceChooser'
import { BEATS_PER_MEASURE, type StepsPerBeat } from '@/components/play/takeToKuden'
import usePlayer, { notesOfOthers } from '@/components/play/usePlayer'
import useSongEdits from '@/components/play/useSongEdits'
import SongsButton from '@/components/songs/SongsButton'
import useLibrary from '@/components/hooks/useLibrary'
import { arrange, type ArrangedSection } from '@/components/song/arrangement'
import { currentSong, readLibrary, updateCurrentSong } from '@/components/song/library'
import { MAIN_PART, isSamePart, partName } from '@/components/song/taikos'
import useMessages from '@/components/i18n/useMessages'

// A phone on its side: wide lines leave the height for the drum.
const SHORT_SCREEN = '@media (max-height: 400px)'

// The song may have changed since the place was chosen.
const placeIn = (sections: ArrangedSection[], place: Place): Place => {
  const section = place.section === null ? undefined : sections[place.section]
  if (!section) return { ...place, section: null, from: 0, to: null }
  const from = Math.min(place.from, section.measures)
  const to = place.to === null || from >= section.measures ? null : Math.min(place.to, section.measures)
  return { ...place, from, to }
}

const useArrangement = (kuden: string) => useMemo(() => arrange(kuden), [kuden])

interface Choice {
  songId: string | null
  place: Place
  bpm: number
}

const DEFAULT_BPM = 80

const Play: NextPage = () => {
  const t = useMessages()
  const library = useLibrary()
  const song = currentSong(library)
  const { kuden, tempo } = song
  const arrangement = useArrangement(kuden)
  const { sections, parts, notes } = arrangement

  // What is chosen on the page is only for the song that is open.
  const [chosen, setChosen] = useState<Choice | null>(null)
  const { place: wanted, bpm }: Choice =
    chosen?.songId === library.currentId
      ? chosen
      : { songId: library.currentId, place: { part: parts[0] ?? MAIN_PART, section: null, from: 0, to: null }, bpm: tempo ?? DEFAULT_BPM }
  const place = placeIn(sections, wanted)
  const choose = (changes: Partial<Choice>) =>
    setChosen({ place, bpm, ...changes, songId: readLibrary().currentId })

  const [stepsPerBeat, setStepsPerBeat] = useState<StepsPerBeat>(2)
  const [problem, setProblem] = useState<string | null>(null)
  const [paused, setPaused] = useState<{ beat: number; of: string } | null>(null)
  const controls = useRef<HTMLDivElement>(null)
  const edits = useSongEdits(library)
  const { recorded } = edits

  const section = place.section === null ? null : sections[place.section]
  // After the last measure there is nothing to hear, so the whole section plays.
  const isAfterEnd = section !== null && place.from >= section.measures
  const listenFrom = section ? section.start + (isAfterEnd ? 0 : place.from) : 0
  const listenTo = section ? section.start + (place.to ?? section.measures) : arrangement.measures
  const isPlayable = listenTo > listenFrom
  // A pause is only good for what was playing.
  const playing = JSON.stringify([library.currentId, kuden, listenFrom, listenTo])
  const pausedAt = paused?.of === playing ? paused.beat : null

  const showPlace = (place: Place | null) =>
    choose({ place: place ?? { part: wanted.part, section: null, from: 0, to: null } })

  const { mode, beat, hitCount, start, stop, hit, unlockSound } = usePlayer({
    part: place.part,
    parts,
    onTake: (take) => {
      const done = edits.addTake(place, take, stepsPerBeat)
      if (done === null) setProblem(t.emptyTake)
      else if (done === 'no-room') setProblem(t.takeDoesNotFit)
      else showPlace(done.recorded.place)
    },
    onPause: (beat) => setPaused(beat === null ? null : { beat, of: playing }),
  })
  const isRecording = mode === 'record'
  const isListening = mode === 'listen'

  // Follows the song in the score, on each beat.
  const heard = useMemo(() => {
    const own = notes.filter(({ part }) => isSamePart(part, place.part))
    return own.length > 0 ? own : notes
  }, [notes, place.part])
  const followed = isListening ? (heard.findLast((note) => note.beat < beat + 1)?.to ?? null) : null

  const score = useKudenTranslate(kuden)

  const listen = () => {
    setProblem(null)
    start({ mode: 'listen', bpm, from: pausedAt ?? listenFrom * BEATS_PER_MEASURE, to: listenTo * BEATS_PER_MEASURE, notes })
  }

  const record = () => {
    setProblem(null)
    setPaused(null)
    controls.current?.scrollIntoView({ block: 'start' })
    // The others play along up to the end of the section.
    const from = section ? (section.start + place.from) * BEATS_PER_MEASURE : arrangement.measures * BEATS_PER_MEASURE
    const to = section && place.to !== null ? (section.start + place.to) * BEATS_PER_MEASURE : undefined
    const end = section ? (section.start + (place.to ?? section.measures)) * BEATS_PER_MEASURE : from
    start({
      mode: 'record',
      bpm,
      from,
      to,
      notes: notesOfOthers(notes, place.part).filter((note) => note.beat >= from && note.beat < end),
    })
  }

  const changeSpeed = (stepsPerBeat: StepsPerBeat) => {
    setStepsPerBeat(stepsPerBeat)
    setProblem(null)
    const done = edits.roundAgain(stepsPerBeat)
    if (done === 'no-room') setProblem(t.takeDoesNotFit)
    else if (done) showPlace(done.recorded.place)
  }

  const name = partName(place.part)
  let plan = notes.length > 0 ? t.planEnd(name) : t.planStart(name)
  if (section && place.to !== null) plan = t.planRange(name, section.start + place.from + 1, section.start + place.to)
  else if (section) plan = t.planOpen(name, section.start + place.from + 1)

  let status = t.beforeTake
  if (isRecording) status = beat < 0 ? t.getReady : t.recording(hitCount)
  else if (isListening) status = t.playing(Math.floor(beat / BEATS_PER_MEASURE) + 1)
  else if (problem) status = problem
  else if (pausedAt !== null) status = t.paused(Math.floor(pausedAt / BEATS_PER_MEASURE) + 1)
  else if (recorded) {
    const { start } = sections[recorded.place.section]
    status = t.takeReady(start + recorded.place.from + 1, start + recorded.place.to)
  }

  return (
    <Container maxWidth="sm" sx={{ touchAction: 'manipulation', pb: 4, [SHORT_SCREEN]: { maxWidth: 'none' } }}>
      <Head>
        <title>{t.playTheTaiko}</title>
      </Head>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1.5, mb: 2 }}>
        <Typography component="h1" variant="h6" noWrap sx={{ flex: 1 }}>
          {song.title.trim() || t.untitled}
        </Typography>
        {!mode && <SongsButton />}
      </Box>
      <PlaceChooser
        kuden={kuden}
        arrangement={arrangement}
        place={place}
        disabled={mode !== null}
        onPlace={(place) => {
          setProblem(null)
          choose({ place })
        }}
        onNewSection={(name) => {
          setProblem(null)
          const section = edits.addSection(place, name)
          choose({ place: { part: place.part, section, from: 0, to: null } })
        }}
      />
      <Typography variant="body2" data-testid="plan" sx={{ mt: 1 }}>
        {plan}
      </Typography>
      {section && section.measures > 0 && (
        <Typography variant="body2" color="text.secondary">
          {t.measureHint}
        </Typography>
      )}

      <Box ref={controls} sx={{ pt: 1, scrollMarginTop: '64px' }}>
        {/* On phones, the note speed has a line of its own below the tempo. */}
        <Box sx={{ display: 'flex', flexWrap: { xs: 'wrap', sm: 'nowrap' }, alignItems: 'center', columnGap: 2 }}>
          <Typography id="tempo-label" variant="body2" sx={{ whiteSpace: 'nowrap', minWidth: 62 }}>
            {t.bpm(bpm)}
          </Typography>
          <Slider
            aria-label={t.tempo}
            sx={{ flex: 1 }}
            value={bpm}
            min={Math.min(40, bpm)}
            max={Math.max(180, bpm)}
            step={5}
            disabled={mode !== null}
            onChange={(_, value) => choose({ bpm: value as number })}
          />
          <ToggleButtonGroup
            exclusive
            size="small"
            aria-label={t.noteSpeed}
            aria-describedby="note-speed-hint"
            sx={{ width: { xs: '100%', sm: 'auto' } }}
            value={stepsPerBeat}
            disabled={mode !== null}
            onChange={(_, value: StepsPerBeat | null) => value && changeSpeed(value)}
          >
            {([[2, t.normalNotes], [4, t.fastNotes]] as const).map(([value, name]) => (
              <ToggleButton key={value} value={value} sx={{ flex: 1, whiteSpace: 'nowrap', textTransform: 'none' }}>
                {name}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
        </Box>
        {/* Room for two lines, so that the drum stays in place for any choice. */}
        <Typography
          id="note-speed-hint"
          variant="body2"
          color="text.secondary"
          sx={{ mt: 0.5, minHeight: '2.86em', [SHORT_SCREEN]: { minHeight: 0 } }}
        >
          {stepsPerBeat === 2 ? t.normalNotesHint : t.fastNotesHint}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', columnGap: 1.5, flexWrap: { xs: 'wrap', sm: 'nowrap' }, mt: 0.5 }}>
          <Button
            variant="contained"
            color={isRecording ? 'error' : 'primary'}
            disabled={isListening}
            onClick={isRecording ? stop : record}
            sx={{ minWidth: 80, px: 1.5 }}
          >
            {isRecording ? t.stop : t.record}
          </Button>
          <Button
            variant="outlined"
            disabled={isRecording || !isPlayable}
            onClick={isListening ? stop : listen}
            sx={{ minWidth: 80, px: 1.5, whiteSpace: 'nowrap' }}
          >
            {isListening ? t.pause : t.listen}
          </Button>
          {/* For those who play with the sound off. */}
          <Box data-testid="beat" data-beat={isRecording ? beat : ''} aria-hidden sx={{ display: 'flex', gap: { xs: 0.5, sm: 1 } }}>
            {Array.from({ length: BEATS_PER_MEASURE }, (_, i) => {
              const isOn = mode !== null && (beat + BEATS_PER_MEASURE) % BEATS_PER_MEASURE === i
              const color = isRecording && beat < 0 ? 'warning.main' : 'error.main'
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
          <Typography variant="body2" role="status" sx={{ flex: { xs: '1 0 100%', sm: 1 }, minHeight: { xs: 24, sm: 40 }, mt: { xs: 0.5, sm: 0 }, display: 'flex', alignItems: 'center' }}>
            {status}
          </Typography>
        </Box>
      </Box>

      <TaikoPad onHit={hit} onRelease={unlockSound} />

      {/* Stays in place but hidden while recording, so that nothing moves and
          no score is under the player's hands. */}
      <Box sx={{ visibility: isRecording ? 'hidden' : 'visible' }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 1 }}>
          {(edits.canUndo || edits.canRedo) && (
            <>
              <Button variant="outlined" disabled={!edits.canUndo || isListening} onClick={() => showPlace(edits.undo())}>
                {t.undo}
              </Button>
              <Button disabled={!edits.canRedo || isListening} onClick={() => showPlace(edits.redo())}>
                {t.redo}
              </Button>
            </>
          )}
          {recorded && (
            <Button
              disabled={isListening}
              onClick={() => showPlace({ ...recorded.place, from: recorded.place.to, to: null })}
            >
              {t.continueFrom(sections[recorded.place.section].start + recorded.place.to + 1)}
            </Button>
          )}
          {kuden.trim() && tempo !== bpm && (
            <Button disabled={isListening} onClick={() => updateCurrentSong({ tempo: bpm })}>
              {t.useTempo(bpm)}
            </Button>
          )}
        </Box>
        {recorded && (
          <Box component="section" aria-label={t.lastTake}>
            {recorded.result.dropped > 0 && (
              <Alert severity="warning" sx={{ mb: 1 }}>
                {t.droppedHits(recorded.result.dropped)}
                {stepsPerBeat === 2 && ` ${t.tryFasterNotes}`}
              </Alert>
            )}
            {recorded.result.doubtful > 0 && (
              <Alert severity="info" sx={{ mb: 1 }}>
                {t.doubtfulHits(recorded.result.doubtful, recorded.result.written)}
              </Alert>
            )}
            <Typography data-testid="take-kuden" sx={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
              {recorded.result.kuden}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
              {t.switchNoteSpeed}
            </Typography>
          </Box>
        )}
        {notes.length > 0 && <AbcRender {...score} cursor={followed} />}
      </Box>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
        {t.playAdvice}{' '}
        <Link component={NextLink} href="/">
          {t.backToEditor}
        </Link>
      </Typography>
    </Container>
  )
}

export default Play
