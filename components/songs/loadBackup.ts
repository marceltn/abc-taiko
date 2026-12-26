import { MAX_BACKUP_BYTES, songsFromBackup } from '../song/backup'
import { mergeSongs } from '../song/library'
import { currentMessages } from '../i18n/language'

// Adds the songs of the file and says what happened.
export default async function loadBackup(file: File): Promise<{ ok: boolean; message: string }> {
  const t = currentMessages()
  const failed = (message: string) => ({ ok: false, message: t.backupFailed(message) })

  let text: string
  try {
    if (file.size > MAX_BACKUP_BYTES) return failed(t.backupTooBig)
    text = await file.text()
  } catch {
    return failed(t.backupNotOpened)
  }

  const backup = songsFromBackup(text)
  if ('problem' in backup) {
    return failed(backup.problem === 'newer' ? t.backupNewer : t.backupBroken)
  }

  const result = mergeSongs(backup.songs)
  if (!result) return failed(t.backupNoRoom)

  const parts = [t.songsAdded(result.added)]
  if (result.keptBoth) parts.push(t.songsKeptBoth(result.keptBoth))
  if (result.alreadyHere) parts.push(t.songsAlreadyHere(result.alreadyHere))
  if (backup.unreadable) parts.push(t.songsUnreadable(backup.unreadable))
  return { ok: backup.unreadable === 0, message: parts.join(' ') }
}
