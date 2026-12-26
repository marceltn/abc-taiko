import { useEffect } from 'react'
import { useColorScheme } from '@mui/material/styles'
import { BROWSER_BAR } from '@/src/theme'

// The browser colours its own bar by the mode of the device. This makes it
// follow the mode chosen in the app.
export default function BrowserBar() {
  const { colorScheme } = useColorScheme()

  useEffect(() => {
    if (!colorScheme) return
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute('content', BROWSER_BAR[colorScheme]))
  }, [colorScheme])

  return null
}
