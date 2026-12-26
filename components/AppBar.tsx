import * as React from 'react';
import NextLink from 'next/link';
import { useRouter } from 'next/router';
import AppBarUI from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import NoteGuide from './NoteGuide';
import SettingsButton from './SettingsButton';
import useMessages from './i18n/useMessages';

export default function AppBar() {
  const { pathname } = useRouter();
  const t = useMessages();
  return (
    // Stays on screen on phones, to keep the note guide in reach of a long kuden.
    <Box sx={{ flexGrow: 1, position: { xs: 'sticky', md: 'static' }, top: 0, zIndex: 'appBar' }}>
      <AppBarUI position="static">
        <Toolbar sx={{ gap: 1 }}>
          {/* <Drawer /> */}
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            abc taiko
          </Typography>
          {pathname !== '/play' && (
            <Button component={NextLink} href="/play" color="inherit" variant="outlined">
              {t.play}
            </Button>
          )}
          <NoteGuide />
          <SettingsButton />
          {/* <Button color="inherit">Login</Button> */}
        </Toolbar>
      </AppBarUI>
    </Box>
  );
}
