import { MAX_BACKUP_BYTES, songsFromBackup } from '../song/backup'
import { mergeSongs } from '../song/library'

const songs = (count: number) => `${count} ${count === 1 ? 'song' : 'songs'}`

// Adds the songs of the file and says what happened.
export default async function loadBackup(file: File): Promise<{ ok: boolean; message: string }> {
  const failed = (message: string) => ({ ok: false, message: `${message} Your songs did not change.` })

  let text: string
  try {
    if (file.size > MAX_BACKUP_BYTES) return failed('This file is too big to be a backup.')
    text = await file.text()
  } catch {
    return failed('This file could not be opened.')
  }

  const backup = songsFromBackup(text)
  if ('problem' in backup) {
    return failed(
      backup.problem === 'newer'
        ? 'This backup needs a newer version of the page. Reload the page and try again.'
        : 'This file is not a backup of abc taiko, or part of it is missing.'
    )
  }

  const result = mergeSongs(backup.songs)
  if (!result) return failed('There is no room in this browser for the songs of this backup.')

  const parts = [`${songs(result.added)} added.`]
  if (result.keptBoth) {
    parts.push(`${songs(result.keptBoth)} differed from yours, so the other version was added with "(backup)" in the title.`)
  }
  if (result.alreadyHere) parts.push(`${songs(result.alreadyHere)} already here.`)
  if (backup.unreadable) parts.push(`${songs(backup.unreadable)} could not be read.`)
  return { ok: backup.unreadable === 0, message: parts.join(' ') }
}
