import React, { useRef, useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Menu,
  MenuItem,
  Snackbar,
  TextField,
  Typography,
  useMediaQuery,
  useTheme,
} from '@mui/material'
import CloseIcon from '@mui/icons-material/Close'
import MoreVertIcon from '@mui/icons-material/MoreVert'
import useLibrary from '../hooks/useLibrary'
import { MAX_TITLE_LENGTH } from '../song/song'
import {
  deleteSong,
  duplicateSong,
  openSong,
  restoreSong,
  updateSong,
  type LibrarySong,
} from '../song/library'
import loadBackup from './loadBackup'
import saveBackup from './saveBackup'
import useMessages, { useLanguage } from '../i18n/useMessages'

interface SongsDialogProps {
  open: boolean
  onClose: () => void
}

export default function SongsDialog({ open, onClose }: SongsDialogProps) {
  const t = useMessages()
  const language = useLanguage()
  const nameOf = (song: LibrarySong) => song.title.trim() || t.untitled
  const dateOf = (time: number) => new Date(time).toLocaleDateString(language, { dateStyle: 'medium' })

  const { songs, currentId, lastBackup } = useLibrary()
  const fullScreen = useMediaQuery(useTheme().breakpoints.down('sm'))
  const fileInput = useRef<HTMLInputElement>(null)
  const [menu, setMenu] = useState<{ song: LibrarySong; anchor: HTMLElement } | null>(null)
  const [renaming, setRenaming] = useState<{ id: string; title: string } | null>(null)
  const [deleted, setDeleted] = useState<{ song: LibrarySong; wasOpen: boolean } | null>(null)
  const [loaded, setLoaded] = useState<{ ok: boolean; message: string } | null>(null)

  const close = () => {
    setLoaded(null)
    onClose()
  }

  const openAndClose = (id: string | null) => {
    openSong(id)
    close()
  }

  const fromMenu = (action: (song: LibrarySong) => void) => () => {
    if (menu) action(menu.song)
    setMenu(null)
  }

  const onFile = async (ev: React.ChangeEvent<HTMLInputElement>) => {
    const input = ev.target
    const file = input.files?.[0]
    if (file) setLoaded(await loadBackup(file))
    // So that choosing the same file again also counts.
    input.value = ''
  }

  const undoDelete = () => {
    if (!deleted) return
    restoreSong(deleted.song)
    if (deleted.wasOpen) openSong(deleted.song.id)
    setDeleted(null)
  }

  // Inside the dialog while it is open: a dialog hides the rest of the page from
  // screen readers.
  const undoBar = (
    <Snackbar
      key={deleted?.song.id}
      open={!!deleted}
      message={deleted && t.deleted(nameOf(deleted.song))}
      autoHideDuration={15_000}
      onClose={(_, reason) => reason !== 'clickaway' && setDeleted(null)}
      action={
        <Button color="inherit" size="small" onClick={undoDelete}>
          {t.undo}
        </Button>
      }
    />
  )

  return (
    <>
      <Dialog
        open={open}
        onClose={close}
        fullScreen={fullScreen}
        fullWidth
        maxWidth="sm"
        aria-labelledby="songs-title"
      >
        <DialogTitle id="songs-title" sx={{ pr: 7 }}>
          {t.yourSongs}
        </DialogTitle>
        <IconButton aria-label={t.closeSongs} onClick={close} sx={{ position: 'absolute', right: 8, top: 12 }}>
          <CloseIcon />
        </IconButton>
        <DialogContent>
          <Button variant="contained" fullWidth onClick={() => openAndClose(null)}>
            {t.newSong}
          </Button>

          {songs.length === 0 ? (
            <Typography sx={{ my: 3 }}>{t.noSongs}</Typography>
          ) : (
            <List aria-label={t.songs}>
              {songs.map((song) => (
                <ListItem
                  key={song.id}
                  disablePadding
                  secondaryAction={
                    <IconButton
                      edge="end"
                      aria-label={t.optionsFor(nameOf(song))}
                      aria-haspopup="menu"
                      onClick={(ev) => setMenu({ song, anchor: ev.currentTarget })}
                    >
                      <MoreVertIcon />
                    </IconButton>
                  }
                >
                  <ListItemButton
                    selected={song.id === currentId}
                    aria-current={song.id === currentId || undefined}
                    onClick={() => openAndClose(song.id)}
                  >
                    <ListItemText
                      primary={nameOf(song)}
                      secondary={`${dateOf(song.updated)} · ${song.kuden.trim().slice(0, 80) || t.noKuden}`}
                      slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}

          <Typography variant="h6" component="h3" gutterBottom>
            {t.backup}
          </Typography>
          <Typography variant="body2" gutterBottom>
            {t.backupAdvice}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {lastBackup ? t.lastBackup(dateOf(lastBackup)) : t.noBackup}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2 }}>
            <Button variant="outlined" disabled={songs.length === 0} onClick={saveBackup}>
              {t.saveBackup}
            </Button>
            <Button variant="outlined" onClick={() => fileInput.current?.click()}>
              {t.loadBackup}
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              aria-label={t.backupFile}
              hidden
              onChange={onFile}
            />
          </Box>
          {loaded && <Alert severity={loaded.ok ? 'success' : 'warning'}>{loaded.message}</Alert>}
        </DialogContent>
        {open && undoBar}
      </Dialog>

      <Menu open={!!menu} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        <MenuItem onClick={fromMenu(({ id, title }) => setRenaming({ id, title }))}>{t.rename}</MenuItem>
        <MenuItem onClick={fromMenu(duplicateSong)}>{t.duplicate}</MenuItem>
        <MenuItem
          onClick={fromMenu((song) => {
            setDeleted({ song, wasOpen: song.id === currentId })
            deleteSong(song.id)
          })}
        >
          {t.delete}
        </MenuItem>
      </Menu>

      <Dialog open={!!renaming} onClose={() => setRenaming(null)} fullWidth maxWidth="xs" aria-labelledby="rename-title">
        <form
          onSubmit={(ev) => {
            ev.preventDefault()
            if (renaming) updateSong(renaming.id, { title: renaming.title })
            setRenaming(null)
          }}
        >
          <DialogTitle id="rename-title">{t.renameSong}</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              variant="standard"
              label={t.newTitle}
              value={renaming?.title ?? ''}
              onChange={(ev) => renaming && setRenaming({ ...renaming, title: ev.target.value })}
              slotProps={{ htmlInput: { maxLength: MAX_TITLE_LENGTH } }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRenaming(null)}>{t.cancel}</Button>
            <Button type="submit">{t.rename}</Button>
          </DialogActions>
        </form>
      </Dialog>

      {!open && undoBar}
    </>
  )
}
