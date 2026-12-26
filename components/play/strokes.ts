import type { Stroke } from './takeToKuden'

// Where the skin ends and the rim starts, as a part of the drum's radius.
export const SKIN_RADIUS = 0.66

// The place on the drum gives the hand and the kind of stroke. x and y are
// distances from the centre, in the same unit as the radius. Anything outside
// the skin is the rim, even past the edge of the drum, so that a thumb does not
// have to aim at a thin ring.
export const strokeAt = (x: number, y: number, radius: number): Stroke => {
  const isRim = Math.hypot(x, y) > radius * SKIN_RADIUS
  if (x < 0) return isRim ? 'ran' : 'kon'
  return isRim ? 'can' : 'don'
}

// Physical keys, so that they stay side by side on any keyboard layout.
export const strokeKeys: Record<string, Stroke> = {
  KeyD: 'ran',
  KeyF: 'kon',
  KeyJ: 'don',
  KeyK: 'can',
}
