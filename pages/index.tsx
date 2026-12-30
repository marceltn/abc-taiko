import * as React from 'react';
import { useRef, useState } from 'react';
import type { NextPage } from 'next';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Copyright from '@/components/Copyright';
import { Grid } from '@mui/material';
import KudenInput from '@/components/inputs/KudenInput';
import AbcRender from '@/components/AbcRender';
import useKudenTranslate from '@/components/hooks/useKudenTranslate';
import useLibrary from '@/components/hooks/useLibrary';
import { Help } from '@/components/Help';
import TaikoNotationLink from '@/components/TaikoNotationLink';
import MusicTitleInput from '@/components/inputs/MusicTitleInput';
import AddSectionButton from '@/components/inputs/AddSectionButton';
import AddTaikoButton from '@/components/inputs/AddTaikoButton';
import ExampleButton from '@/components/inputs/ExampleButton';
import TempoInput from '@/components/inputs/TempoInput';
import selectText from '@/components/inputs/selectText';
import ShareButton from '@/components/ShareButton';
import SongsButton from '@/components/songs/SongsButton';
import BackupNotice from '@/components/songs/BackupNotice';
import { currentSong, updateCurrentSong } from '@/components/song/library';

const Home: NextPage = () => {
  const library = useLibrary()
  const song = currentSong(library)
  const { title: musicTitle, kuden, tempo } = song
  const { abc, notes, staffWidth } = useKudenTranslate(kuden, musicTitle, tempo)
  const [cursor, setCursor] = useState<number | null>(null)
  const kudenInput = useRef<HTMLTextAreaElement>(null)
  const kudenBox = useRef<HTMLElement>(null)

  return (
    <Container maxWidth="lg">
      <Box
        sx={{
          my: 4,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <Grid container spacing={2} sx={{ width: '100%' }}>
          <Grid size={12} sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: { xs: 1, sm: 2 } }}>
            <MusicTitleInput
              musicTitle={musicTitle}
              setMusicTitle={(title) => updateCurrentSong({ title })}
            />
            <TempoInput tempo={tempo} setTempo={(tempo) => updateCurrentSong({ tempo })} />
            {/* Together, so that on a very narrow phone both go to the line below. */}
            <Box sx={{ display: 'flex', gap: { xs: 1, sm: 2 } }}>
              <SongsButton />
              <ShareButton song={song} />
            </Box>
          </Grid>
          <Grid
            size={{ xs: 12, md: 10 }}
            sx={{
              // While the keyboard of a phone is open, the last notes can still
              // scroll to above it.
              '@media (pointer: coarse)': { '&:has(#kuden-input:focus)': { pb: '60vh' } },
            }}
          >
            <KudenInput
              kuden={kuden}
              setKuden={(kuden) => updateCurrentSong({ kuden })}
              onCursor={setCursor}
              inputRef={kudenInput}
              boxRef={kudenBox}
            />
            <AddSectionButton
              kuden={kuden}
              setKuden={(kuden) => updateCurrentSong({ kuden })}
              inputRef={kudenInput}
            />
            <AddTaikoButton
              kuden={kuden}
              setKuden={(kuden) => updateCurrentSong({ kuden })}
              inputRef={kudenInput}
            />
            <ExampleButton />
            {/* Below the kuden, so that it never moves the text while typing. */}
            <BackupNotice library={library} />
            <AbcRender
              abc={abc}
              staffWidth={staffWidth}
              notes={notes}
              cursor={cursor}
              coverRef={kudenBox}
              onNoteClick={({ from, to }) => kudenInput.current && selectText(kudenInput.current, from, to)}
            />
          </Grid>
          <Grid size={{ md: 2 }} sx={{ display: { xs: 'none', md: 'block'}}}>
            <Help />
          </Grid>
        </Grid>
        <TaikoNotationLink />
        <Copyright />
      </Box>
    </Container>
  );
};

export default Home;
