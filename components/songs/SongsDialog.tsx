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

interface SongsDialogProps {
  open: boolean
  onClose: () => void
}

const nameOf = (song: LibrarySong) => song.title.trim() || 'Untitled'
const dateOf = (time: number) => new Date(time).toLocaleDateString(undefined, { dateStyle: 'medium' })

export default function SongsDialog({ open, onClose }: SongsDialogProps) {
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
      message={deleted && `Deleted ${nameOf(deleted.song)}`}
      autoHideDuration={15_000}
      onClose={(_, reason) => reason !== 'clickaway' && setDeleted(null)}
      action={
        <Button color="inherit" size="small" onClick={undoDelete}>
          Undo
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
          Your songs
        </DialogTitle>
        <IconButton aria-label="Close songs" onClick={close} sx={{ position: 'absolute', right: 8, top: 12 }}>
          <CloseIcon />
        </IconButton>
        <DialogContent>
          <Button variant="contained" fullWidth onClick={() => openAndClose(null)}>
            New song
          </Button>

          {songs.length === 0 ? (
            <Typography sx={{ my: 3 }}>No songs yet. What you write is saved here by itself.</Typography>
          ) : (
            <List aria-label="Songs">
              {songs.map((song) => (
                <ListItem
                  key={song.id}
                  disablePadding
                  secondaryAction={
                    <IconButton
                      edge="end"
                      aria-label={`Options for ${nameOf(song)}`}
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
                      secondary={`${dateOf(song.updated)} · ${song.kuden.trim().slice(0, 80) || 'No kuden'}`}
                      slotProps={{ primary: { noWrap: true }, secondary: { noWrap: true } }}
                    />
                  </ListItemButton>
                </ListItem>
              ))}
            </List>
          )}

          <Typography variant="h6" component="h3" gutterBottom>
            Backup
          </Typography>
          <Typography variant="body2" gutterBottom>
            Your songs are only in this browser. Safari can erase them if you use it for 7 days without
            opening this page. Keep a backup file in iCloud Drive or Google Drive, and load it here or on
            another device.
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {lastBackup ? `Last backup: ${dateOf(lastBackup)}` : 'No backup yet'}
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, my: 2 }}>
            <Button variant="outlined" disabled={songs.length === 0} onClick={saveBackup}>
              Save backup
            </Button>
            <Button variant="outlined" onClick={() => fileInput.current?.click()}>
              Load backup
            </Button>
            <input
              ref={fileInput}
              type="file"
              accept=".json,application/json"
              aria-label="Backup file"
              hidden
              onChange={onFile}
            />
          </Box>
          {loaded && <Alert severity={loaded.ok ? 'success' : 'warning'}>{loaded.message}</Alert>}
        </DialogContent>
        {open && undoBar}
      </Dialog>

      <Menu open={!!menu} anchorEl={menu?.anchor} onClose={() => setMenu(null)}>
        <MenuItem onClick={fromMenu(({ id, title }) => setRenaming({ id, title }))}>Rename</MenuItem>
        <MenuItem onClick={fromMenu(duplicateSong)}>Duplicate</MenuItem>
        <MenuItem
          onClick={fromMenu((song) => {
            setDeleted({ song, wasOpen: song.id === currentId })
            deleteSong(song.id)
          })}
        >
          Delete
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
          <DialogTitle id="rename-title">Rename song</DialogTitle>
          <DialogContent>
            <TextField
              autoFocus
              fullWidth
              variant="standard"
              label="New title"
              value={renaming?.title ?? ''}
              onChange={(ev) => renaming && setRenaming({ ...renaming, title: ev.target.value })}
              slotProps={{ htmlInput: { maxLength: MAX_TITLE_LENGTH } }}
            />
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setRenaming(null)}>Cancel</Button>
            <Button type="submit">Rename</Button>
          </DialogActions>
        </form>
      </Dialog>

      {!open && undoBar}
    </>
  )
}
