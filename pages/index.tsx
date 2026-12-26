import * as React from 'react';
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
import ShareButton from '@/components/ShareButton';
import SongsButton from '@/components/songs/SongsButton';
import BackupNotice from '@/components/songs/BackupNotice';
import { currentSong, updateCurrentSong } from '@/components/song/library';

const Home: NextPage = () => {
  const library = useLibrary()
  const { title: musicTitle, kuden } = currentSong(library)
  const [original, abc] = useKudenTranslate(kuden, musicTitle)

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
            <SongsButton />
            <ShareButton song={{ title: musicTitle, kuden }} />
          </Grid>
          <Grid size={{ xs: 12, md: 10 }}>
            <KudenInput
              kuden={kuden}
              setKuden={(kuden) => updateCurrentSong({ kuden })}
            />
            {/* Below the kuden, so that it never moves the text while typing. */}
            <BackupNotice library={library} />
            <AbcRender
              abc={abc}
            ></AbcRender>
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
