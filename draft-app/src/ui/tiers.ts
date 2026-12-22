export type Tier = 'bronze' | 'silver' | 'gold' | 'rare'

/** Zentrale Effektdauern (ms), damit sie leicht anpassbar sind. */
export const WALKOUT_MS = { big: 3000, normal: 1500 } as const
export const FLIP_STAGGER_S = 0.25
export const FAN_STAGGER_S = 0.08

export function ratingTier(overall: number): Tier {
  if (overall >= 86) return 'rare'
  if (overall >= 75) return 'gold'
  if (overall >= 65) return 'silver'
  return 'bronze'
}

export function isWalkout(overall: number): boolean {
  return overall >= 86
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
