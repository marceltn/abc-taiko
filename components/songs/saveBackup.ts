import { songsToBackup } from '../song/backup'
import { markBackup, readLibrary } from '../song/library'

// On phones, opens the share sheet, where the file can go to iCloud Drive or
// Google Drive. Elsewhere, or where a file cannot be shared, downloads it.
export default async function saveBackup() {
  const time = Date.now()
  const { songs } = readLibrary()
  const day = new Date(time).toLocaleDateString('sv') // 2026-12-31
  const file = new File([songsToBackup(songs)], `abc-taiko-${day}.json`, { type: 'application/json' })

  const isTouch = window.matchMedia('(pointer: coarse)').matches
  if (isTouch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      markBackup(time)
      return
    } catch (error) {
      // The person closed the share sheet, so there is no backup.
      if ((error as Error).name === 'AbortError') return
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  // Safari still reads the file after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
  markBackup(time)
}
