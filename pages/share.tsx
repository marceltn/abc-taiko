import * as React from 'react';
import { useMemo, useSyncExternalStore } from 'react';
import type { NextPage } from 'next';
import Head from 'next/head';
import NextLink from 'next/link';
import { Button, Container, Typography } from '@mui/material';
import SharedScore from '@/components/SharedScore';
import { songFromHash } from '@/components/song/shareLink';
import useMessages from '@/components/i18n/useMessages';

const subscribe = (onChange: () => void) => {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
};

const Share: NextPage = () => {
  const t = useMessages();
  // null while the server renders the page: only the browser knows the hash.
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => null);
  const result = useMemo(() => (hash === null ? null : songFromHash(hash)), [hash]);
  const title = (result && 'song' in result && result.song.title.trim()) || t.taikoScore;

  return (
    <Container maxWidth="lg" sx={{ my: 4 }}>
      <Head>
        <title>{`${title} · abc taiko`}</title>
      </Head>
      {result && 'song' in result && <SharedScore song={result.song} />}
      {result && 'problem' in result && (
        <>
          <Typography variant="h5" component="h1" gutterBottom>
            {t.linkProblems[result.problem].heading}
          </Typography>
          <Typography sx={{ mb: 2 }}>{t.linkProblems[result.problem].advice}</Typography>
          <Button component={NextLink} href="/" variant="contained">
            {t.writeScore}
          </Button>
        </>
      )}
    </Container>
  );
};

export default Share;
