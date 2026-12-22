export type Tier = 'bronze' | 'silver' | 'gold' | 'rare' | 'icon'

/** Zentrale Effektdauern (ms), damit sie leicht anpassbar sind. */
export const WALKOUT_MS = { icon: 3000, rare: 1500 } as const
export const FLIP_STAGGER_S = 0.25
export const FAN_STAGGER_S = 0.08

export function ratingTier(overall: number): Tier {
  if (overall >= 90) return 'icon'
  if (overall >= 86) return 'rare'
  if (overall >= 80) return 'gold'
  if (overall >= 75) return 'silver'
  return 'bronze'
}

export function isWalkout(overall: number): boolean {
  return overall >= 86
}

const GOLD = 'bg-gradient-to-br from-yellow-200 via-amber-400 to-yellow-600 text-amber-950'

export function tierClasses(t: Tier): string {
  switch (t) {
    case 'bronze': return 'bg-gradient-to-br from-amber-700 to-amber-950 text-amber-50'
    case 'silver': return 'bg-gradient-to-br from-slate-200 to-slate-500 text-slate-900'
    case 'gold': return GOLD
    case 'rare': return `${GOLD} card-shine`
    case 'icon': return 'bg-gradient-to-br from-indigo-950 via-fuchsia-700 to-amber-300 text-white shadow-[0_0_40px_#e879f9aa] card-holo'
  }
}
