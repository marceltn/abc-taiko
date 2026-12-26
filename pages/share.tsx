import * as React from 'react';
import { useMemo, useSyncExternalStore } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import NextLink from 'next/link';
import { Button, Container, Typography } from '@mui/material';
import SharedScore from '@/components/SharedScore';
import { songFromHash } from '@/components/song/shareLink';
import type { SongProblem } from '@/components/song/song';

const problems: Record<SongProblem, { heading: string; advice: string }> = {
  broken: {
    heading: 'This link is incomplete',
    advice: 'Part of it was probably lost on the way. Ask for the link again, or copy all of it.',
  },
  newer: {
    heading: 'This score needs a newer version of the page',
    advice: 'Reload the page to update it.',
  },
  'too-long': {
    heading: 'This score is too long to open',
    advice: 'Ask for it in smaller parts.',
  },
};

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

const Share: NextPage = () => {
  // null while the server renders the page: only the browser knows the hash.
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const result = useMemo(() => (hash === null ? null : songFromHash(hash)), [hash]);
  const title = (result && 'song' in result && result.song.title.trim()) || 'Taiko score';

  return (
    <Container maxWidth="lg" sx={{ my: 4 }}>
      <Head>
        <title>{`${title} · abc taiko`}</title>
      </Head>
      {result && 'song' in result && <SharedScore song={result.song} />}
      {result && 'problem' in result && (
        <>
          <Typography variant="h5" component="h1" gutterBottom>
            {problems[result.problem].heading}
          </Typography>
          <Typography sx={{ mb: 2 }}>{problems[result.problem].advice}</Typography>
          <Button component={NextLink} href="/" variant="contained">
            Write a score
          </Button>
        </>
      )}
    </Container>
  );
};

export default Share;
