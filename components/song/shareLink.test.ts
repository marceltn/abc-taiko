import { deflateSync, strToU8 } from 'fflate'
import { MAX_LINK_LENGTH, songFromHash, songToLink } from './shareLink'
import { MAX_KUDEN_LENGTH, MAX_TITLE_LENGTH, songFromJson, songToJson } from './song'

const ORIGIN = 'https://example.com'
const song = { title: 'Matsuri 祭り 🥁', kuden: 'don doko\ncan. ran d/2 k/2\n<b>x</b>' }

const hashOf = (link: string | null) => new URL(link!).hash

// What songToLink would write for any JSON text.
const hashOfJson = (json: string) => {
  const encode = jest.spyOn(JSON, 'stringify').mockReturnValueOnce(json)
  const hash = hashOf(songToLink({ title: '', kuden: '' }, ORIGIN))
  encode.mockRestore()
  return hash
}

// Different at every beat, so that it compresses badly.
const variedKuden = (beats: number) => {
  const words = ['don', 'kon', 'do ko', 'd k d k', 'can', 'ran', 'su', 'donn', 'do.k', 'm']
  let seed = 7
  return Array.from({ length: beats }, () => {
    seed = (seed * 48271) % 2147483647
    return words[seed % words.length]
  }).join(' ')
}

describe('share link', () => {
  it('brings back the same song', () => {
    expect(songFromHash(hashOf(songToLink(song, ORIGIN)))).toEqual({ song })
  })

  it('uses only signs that chat apps keep, and ends in a letter or digit', () => {
    for (let i = 1; i < 200; i++) {
      const link = songToLink({ title: `${i}`, kuden: variedKuden(i) }, ORIGIN)!
      expect(link).toMatch(/^https:\/\/example\.com\/share#[\w-]+\.[0-9a-z]{7}$/)
    }
  })

  // Links already sent to people. Never change these: if one fails, the change
  // breaks scores that were shared before it.
  it.each([
    ['#q1YqU7Iy1FEqySzJSVWyUvJNLCkuLcpUeL507eOmLiUdpezSlNQ8oERKfp5CSn52fkxecmKenkJRYp5SLQA.1jni393', { title: 'Matsuri 祭り', kuden: 'don doko\ncan. ran' }],
  ])('still opens an old link: %s', (hash, expected) => {
    expect(songFromHash(hash)).toEqual({ song: expected })
  })

  it('finds every cut and every changed character', () => {
    const hash = hashOf(songToLink(song, ORIGIN))
    for (let i = 0; i < hash.length; i++) {
      expect(songFromHash(hash.slice(0, i))).toEqual({ problem: 'broken' })
      const other = hash[i] === 'a' ? 'b' : 'a'
      expect(songFromHash(hash.slice(0, i) + other + hash.slice(i + 1))).toEqual({ problem: 'broken' })
    }
  })

  it.each(['.', ')', '>', ',', '%20', '&fbclid=abc', '*'])('ignores "%s" added after the link', (extra) => {
    expect(songFromHash(hashOf(songToLink(song, ORIGIN)) + extra)).toEqual({ song })
  })

  it('fits a song of 1,000 varied measures', () => {
    const long = { title: 'Long', kuden: variedKuden(4000) }
    const link = songToLink(long, ORIGIN)!
    expect(link.length).toBeLessThanOrEqual(MAX_LINK_LENGTH)
    expect(songFromHash(hashOf(link))).toEqual({ song: long })
  })

  it('fits the longest title and kuden allowed', () => {
    const longest = { title: '祭'.repeat(MAX_TITLE_LENGTH), kuden: '\u0001'.repeat(MAX_KUDEN_LENGTH) }
    expect(songFromHash(hashOf(songToLink(longest, ORIGIN)))).toEqual({ song: longest })
  })

  it('refuses a song that does not fit, instead of making a link that fails', () => {
    expect(songToLink({ title: '', kuden: 'd'.repeat(MAX_KUDEN_LENGTH + 1) }, ORIGIN)).toBeNull()
    expect(songToLink({ title: 'a'.repeat(MAX_TITLE_LENGTH + 1), kuden: 'don' }, ORIGIN)).toBeNull()
    expect(songToLink({ title: '', kuden: variedKuden(7000) }, ORIGIN)).toBeNull()
  })

  it('stops a small link that unpacks into a huge text', () => {
    const json = songToJson({ title: '', kuden: 'd'.repeat(5_000_000) })
    expect(deflateSync(strToU8(json)).length).toBeLessThan(MAX_LINK_LENGTH)
    expect(songFromHash(hashOfJson(json))).toEqual({ problem: 'too-long' })
  })
})

describe('song format', () => {
  it('opens a song with fields it does not know, and one with no title', () => {
    expect(songFromJson('{"v":1,"kuden":"don","flute":true}')).toEqual({ song: { title: '', kuden: 'don' } })
  })

  it('keeps the tempo in a link, and leaves a song without one as it was', () => {
    const withTempo = { ...song, tempo: 132 }
    expect(songFromHash(hashOf(songToLink(withTempo, ORIGIN)))).toEqual({ song: withTempo })
    expect(songToJson(song)).toBe(JSON.stringify({ v: 1, ...song }))
    expect(songToJson({ ...song, tempo: undefined })).toBe(songToJson(song))
  })

  it('asks for newer code only in a song with sections', () => {
    const withSections = { title: '', kuden: '[Intro]\ndon\n[Parte A]\nkon' }
    expect(JSON.parse(songToJson(withSections)).v).toBe(2)
    expect(songFromHash(hashOf(songToLink(withSections, ORIGIN)))).toEqual({ song: withSections })
    expect(JSON.parse(songToJson({ title: '[Intro]', kuden: 'don [x] don' })).v).toBe(1)
  })

  it('asks for newer code only in a song that names its taikos', () => {
    for (const kuden of ['don\nshime: doko', '[Intro] Shime : don', 'okedo: don']) {
      expect(JSON.parse(songToJson({ title: '', kuden })).v).toBe(3)
      expect(songFromHash(hashOf(songToLink({ title: '', kuden }, ORIGIN)))).toEqual({ song: { title: '', kuden } })
    }
    expect(JSON.parse(songToJson({ title: 'shime: don', kuden: '[shime: ]\ndon shime: don' })).v).toBe(2)
  })

  it('asks for newer code only in a song that numbers its taikos', () => {
    const numbered = { title: '', kuden: 'don\nokedo 2: kon' }
    expect(JSON.parse(songToJson(numbered)).v).toBe(4)
    expect(songFromHash(hashOf(songToLink(numbered, ORIGIN)))).toEqual({ song: numbered })
    expect(JSON.parse(songToJson({ title: '', kuden: 'shime: don\nokedo 0: don' })).v).toBe(3)
  })

  it.each(['0', '-5', '1000', '90.5', '"90"', 'null', '{}'])('opens a song with the wrong tempo %s, without it', (tempo) => {
    expect(songFromJson(`{"v":1,"title":"","kuden":"don","tempo":${tempo}}`)).toEqual({ song: { title: '', kuden: 'don' } })
  })

  it('says when the song needs newer code', () => {
    expect(songFromJson('{"v":5,"parts":[]}')).toEqual({ problem: 'newer' })
  })

  it.each([
    '', 'don', 'null', '1', '[]', '{}', '{"v":"1","kuden":"don"}', '{"v":1}',
    '{"v":1,"kuden":5}', '{"v":1,"kuden":"don","title":{"a":1}}',
  ])('refuses %s', (json) => {
    expect(songFromJson(json)).toEqual({ problem: 'broken' })
  })
})
