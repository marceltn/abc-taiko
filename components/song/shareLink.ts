import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate'
import { isTooLong, songFromJson, songToJson, type Song, type SongResult } from './song'

// A shared link is /share#<song>.<checksum>. The song is compressed JSON in
// base64url. Browsers never send what follows "#" to the server.

// LINE takes 10,000 characters in a message and WhatsApp 65,536, so this
// leaves room for some words around the link.
export const MAX_LINK_LENGTH = 8_000

// Room for the longest song, even with every character escaped or in Japanese.
const MAX_JSON_BYTES = 200_000

// FNV-1a. Finds links that were cut or changed on the way, which inflate alone
// often misses. It is always 7 letters or digits, so a link never ends in a
// sign that a chat app would leave out of it.
const checksum = (text: string): string => {
  let hash = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193)
  }
  return (hash >>> 0).toString(36).padStart(7, '0')
}

const toBase64Url = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const fromBase64Url = (text: string): Uint8Array =>
  Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (char) => char.charCodeAt(0))

// null when the song does not fit in a link.
export const songToLink = (song: Song, origin: string): string | null => {
  if (isTooLong(song)) return null
  const data = toBase64Url(deflateSync(strToU8(songToJson(song)), { level: 9 }))
  const link = `${origin}/share#${data}.${checksum(data)}`
  return link.length > MAX_LINK_LENGTH ? null : link
}

export const songFromHash = (hash: string): SongResult => {
  // Anything after the checksum was added by the app that carried the link.
  const [, data, sum] = /^#([\w-]+)\.([0-9a-z]{7})(?![0-9a-z])/.exec(hash) ?? []
  if (!data || data.length > MAX_LINK_LENGTH || checksum(data) !== sum) return { problem: 'broken' }

  try {
    // A fixed buffer, so that a small link cannot unpack into a huge text.
    const json = inflateSync(fromBase64Url(data), { out: new Uint8Array(MAX_JSON_BYTES + 1) })
    if (json.length > MAX_JSON_BYTES) return { problem: 'too-long' }
    return songFromJson(strFromU8(json))
  } catch {
    return { problem: 'broken' }
  }
}
