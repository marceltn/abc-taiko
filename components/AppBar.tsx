import * as React from 'react';
import AppBarUI from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Toolbar from '@mui/material/Toolbar';
import Typography from '@mui/material/Typography';
import NoteGuide from './NoteGuide';

export default function AppBar() {
  return (
    // Stays on screen on phones, to keep the note guide in reach of a long kuden.
    <Box sx={{ flexGrow: 1, position: { xs: 'sticky', md: 'static' }, top: 0, zIndex: 'appBar' }}>
      <AppBarUI position="static">
        <Toolbar>
          {/* <Drawer /> */}
          <Typography variant="h6" component="div" sx={{ flexGrow: 1 }}>
            abc taiko
          </Typography>
          <NoteGuide />
          {/* <Button color="inherit">Login</Button> */}
        </Toolbar>
      </AppBarUI>
    </Box>
  );
}
