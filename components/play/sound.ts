import type { Stroke } from './takeToKuden'

export interface TaikoSound {
  // Browsers allow sound only after a tap or a key, so call this from one.
  unlock: () => void
  hit: (stroke: Stroke) => void
  // at: when the click should be heard, on the clock of performance.now().
  click: (at: number, isFirstBeat: boolean) => void
  close: () => void
}

export default function createSound(): TaikoSound {
  let context: AudioContext | null = null
  let noise: AudioBuffer | null = null

  const unlock = () => {
    if (!context) {
      // Without this, the silent switch of an iPhone also mutes the drum.
      const { audioSession } = navigator as { audioSession?: { type: string } }
      if (audioSession) audioSession.type = 'playback'

      context = new AudioContext({ latencyHint: 'interactive' })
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
    oscillator.connect(gain).connect(context!.destination)
    oscillator.start(at)
    oscillator.stop(at + length)
  }

  const tap = (at: number, volume: number) => {
    const source = context!.createBufferSource()
    const gain = context!.createGain()
    source.buffer = noise
    gain.gain.setValueAtTime(volume, at)
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.03)
    source.connect(gain).connect(context!.destination)
    source.start(at)
    source.stop(at + 0.03)
  }

  return {
    unlock,

    hit(stroke) {
      if (context?.state !== 'running') return
      const at = context.currentTime
      // The left hand sounds a little lower, to tell the hands apart.
      const pitch = stroke === 'don' || stroke === 'can' ? 1 : 0.88
      if (stroke === 'don' || stroke === 'kon') {
        tone(190 * pitch, 75 * pitch, { at, length: 0.4, volume: 0.9 })
        tap(at, 0.3)
      } else {
        tone(950 * pitch, 800 * pitch, { at, length: 0.07, volume: 0.4, type: 'triangle' })
        tap(at, 0.4)
      }
    },

    click(at, isFirstBeat) {
      if (context?.state !== 'running') return
      const delay = (at - performance.now()) / 1000 - (context.outputLatency || 0)
      const pitch = isFirstBeat ? 2000 : 1500
      tone(pitch, pitch, {
        at: context.currentTime + Math.max(0, delay),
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
