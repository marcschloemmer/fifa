import { POSITIONS } from '../data/types.ts'
import type { Player, Position } from '../data/types.ts'

export interface PoolStats { total: number; smallest: { position: Position; count: number } }

/** Spielerpool wie in der Engine (Mindest-Rating, Gender-Regel); Positionen inkl. Alternativen. */
export function poolStats(players: readonly Player[], minOverall: number, includeWomen: boolean): PoolStats {
  const pool = players.filter((p) => p.overall >= minOverall && (includeWomen || p.gender === 'M'))
  const counts = new Map<Position, number>(POSITIONS.map((p) => [p, 0]))
  for (const pl of pool) for (const pos of pl.positions) counts.set(pos, (counts.get(pos) ?? 0) + 1)
  let smallest = { position: POSITIONS[0] as Position, count: Infinity }
  for (const [position, count] of counts) if (count < smallest.count) smallest = { position, count }
  return { total: pool.length, smallest }
}
