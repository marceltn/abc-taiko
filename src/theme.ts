import { createTheme } from '@mui/material/styles';
import { red } from '@mui/material/colors';

// Where the choice between light and dark is kept in this browser.
export const COLOR_MODE_KEY = '@abc-taiko/color-mode';

// Colours of the phone's own bar above the page, which match the top bar.
export const BROWSER_BAR = { light: '#556cd6', dark: '#212121' };

// Create a theme instance.
const theme = createTheme({
  cssVariables: { colorSchemeSelector: 'data' },
  colorSchemes: {
    light: {
      palette: {
        primary: {
          main: '#556cd6',
        },
        secondary: {
          main: '#19857b',
        },
        error: {
          main: red.A400,
        },
      },
    },
    // Lighter colours, to be read over a dark page.
    dark: {
      palette: {
        primary: {
          main: '#7d95ff',
        },
        secondary: {
          main: '#5cc4b9',
        },
        error: {
          main: '#ff6b81',
        },
      },
    },
  },
});

export default theme;
