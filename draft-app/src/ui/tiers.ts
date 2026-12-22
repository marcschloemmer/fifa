export type Tier = 'bronze' | 'silver' | 'gold' | 'rare'

/** Zentrale Effektdauern (ms), damit sie leicht anpassbar sind. */
export const WALKOUT_MS = { big: 2400, normal: 1400 } as const
export const FLIP_STAGGER_S = 0.18
export const FLIP_S = 0.45 // Dauer der Kartendrehung
export const FAN_STAGGER_S = 0.08
export const FAN_SETTLE_MS = 400 // Pause nach dem Einfliegen
export const PICK_MS = 400 // Verzögerung nach Kartenwahl

export function ratingTier(overall: number): Tier {
  if (overall >= 86) return 'rare'
  if (overall >= 75) return 'gold'
  if (overall >= 65) return 'silver'
  return 'bronze'
}

export function isWalkout(overall: number): boolean {
  return overall >= 88
}

export function isBigWalkout(overall: number): boolean {
  return overall >= 90
}

const GOLD = 'bg-gradient-to-br from-yellow-200 via-amber-400 to-yellow-600 text-amber-950'

export function tierClasses(t: Tier): string {
  switch (t) {
    case 'bronze': return 'bg-gradient-to-br from-amber-700 to-amber-950 text-amber-50'
    case 'silver': return 'bg-gradient-to-br from-slate-200 to-slate-500 text-slate-900'
    case 'gold': return GOLD
    case 'rare': return `${GOLD} card-shine`
  }
}
