# abc-taiko

> Use Taiko notation (Kuden) with abc notation

*Pre-alpha stage*

[demo](https://abc-taiko.vercel.app/)

## Tests

```sh
npm test          # unit tests
npx playwright install chromium webkit   # once, before the first browser test
npm run test:e2e  # builds the app and tests it in a real browser
```

## Adding notation

The example song (`components/song/exampleSong.ts`) shows everything the notation can do. When you add
or change notation, update in the same pull request:

- the example song
- the note guide (`components/Help.tsx` and `components/HelpWriting.tsx`)
- the names of new sections of the example, and the texts of the guide, in every language (`components/i18n/`)
- the list in `components/song/exampleSong.test.ts`, if it is not a new spelling of a hit or rest

The tests fail if the example or the guide lacks a spelling.

To add a taiko, put it on the list in `components/song/taikos.ts`. Names on that list must stay, because
saved songs use them.
