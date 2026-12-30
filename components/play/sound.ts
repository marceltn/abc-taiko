import { TAIKOS, isSamePart, type Part, type Taiko } from '../song/taikos'
import type { Stroke } from './takeToKuden'

interface Voice {
  // Against the okedo.
  pitch: number
  length: number
}

const [, SHIME, OODAIKO] = TAIKOS
const VOICES = new Map<Taiko, Voice>([
  [SHIME, { pitch: 2.1, length: 0.4 }],
  [OODAIKO, { pitch: 0.62, length: 1.8 }],
])

// Two of the same taiko sound a little apart, by their order in the song.
export const voiceOf = (part: Part, parts: Part[]): Voice => {
  const { pitch, length } = VOICES.get(part.taiko) ?? { pitch: 1, length: 1 }
  const same = parts.filter(({ taiko }) => taiko === part.taiko)
  const place = same.findIndex((each) => isSamePart(each, part))
  return { pitch: pitch * 1.12 ** (place < 0 ? same.length : place), length }
}

export interface TaikoSound {
  // Browsers allow sound only after a tap or a key, so call this from one.
  unlock: () => void
  hit: (stroke: Stroke, voice: Voice) => void
  // at: when it should be heard, on the clock of performance.now().
  note: (at: number, stroke: Stroke, voice: Voice) => void
  click: (at: number, isFirstBeat: boolean) => void
  close: () => void
}

export default function createSound(): TaikoSound {
  let context: AudioContext | null = null
  let noise: AudioBuffer | null = null

  // Several taikos at once would be louder than the speaker can play.
  let output: AudioNode | null = null

  const unlock = () => {
    if (!context) {
      // Without this, the silent switch of an iPhone also mutes the drum.
      const { audioSession } = navigator as { audioSession?: { type: string } }
      if (audioSession) audioSession.type = 'playback'

      context = new AudioContext({ latencyHint: 'interactive' })
      output = context.createDynamicsCompressor()
      output.connect(context.destination)
      noise = context.createBuffer(1, context.sampleRate * 0.1, context.sampleRate)
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    }
    // The page works without sound, so a refusal is not an error.
    if (context.state !== 'running') context.resume().catch(() => {})
  }

  const tone = (
    from: number,
    to: number,
    { at, length, volume, type = 'sine' }: { at: number; length: number; volume: number; type?: OscillatorType }
  ) => {
    const oscillator = context!.createOscillator()
    const gain = context!.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(from, at)
    oscillator.frequency.exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + length)
    oscillator.connect(gain).connect(output!)
    oscillator.start(at)
    oscillator.stop(at + length)
  }

  const tap = (at: number, volume: number) => {
    const source = context!.createBufferSource()
    const gain = context!.createGain()
    source.buffer = noise
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.03)
    source.connect(gain).connect(output!)
    source.start(at)
    source.stop(at + 0.03)
  }

  const strike = (at: number, stroke: Stroke, voice: Voice, volume: number) => {
    // The left hand sounds a little lower, to tell the hands apart.
    const pitch = voice.pitch * (stroke === 'don' || stroke === 'can' ? 1 : 0.88)
    if (stroke === 'don' || stroke === 'kon') {
      tone(190 * pitch, 75 * pitch, { at, length: 0.4 * voice.length, volume: 0.9 * volume })
      // The speaker of a phone is too small for the lowest tones.
      if (voice.pitch < 1) tone(380 * pitch, 150 * pitch, { at, length: 0.3, volume: 0.3 * volume, type: 'triangle' })
      tap(at, 0.3 * volume)
    } else {
      // Less apart than the skins: all the rims are wood.
      const rim = 950 * Math.sqrt(pitch)
      tone(rim, rim * 0.84, { at, length: 0.07, volume: 0.4 * volume, type: 'triangle' })
      tap(at, 0.4 * volume)
    }
  }

  // On the clock of the audio system.
  const timeOf = (at: number) =>
    context!.currentTime + Math.max(0, (at - performance.now()) / 1000 - (context!.outputLatency || 0))

  return {
    unlock,

    hit(stroke, voice) {
      if (context?.state === 'running') strike(context.currentTime, stroke, voice, 1)
    },

    note(at, stroke, voice) {
      if (context?.state === 'running') strike(timeOf(at), stroke, voice, 0.6)
    },

    click(at, isFirstBeat) {
      if (context?.state !== 'running') return
      const pitch = isFirstBeat ? 2000 : 1500
      tone(pitch, pitch, {
        at: timeOf(at),
        length: 0.04,
        volume: 0.25,
        type: 'square',
      })
    },

    close() {
      context?.close().catch(() => {})
      context = null
    },
  }
}
