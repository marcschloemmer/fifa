import type { Player, Position } from '../data/types.ts'

export type BenchGroup = 'GK' | 'DEF' | 'MID' | 'ATT'
export const BENCH_GROUPS: Record<BenchGroup, Position[]> = {
  GK: ['GK'], DEF: ['CB', 'LB', 'RB'], MID: ['CDM', 'CM', 'CAM', 'LM', 'RM'], ATT: ['LW', 'RW', 'ST'],
}
export const BENCH_GROUP_LABEL: Record<BenchGroup, string> = { GK: 'Torwart', DEF: 'Abwehr', MID: 'Mittelfeld', ATT: 'Angriff' }
// Ausweich-Positionen, wenn für eine Slot-Position zu wenige exakte Kandidaten da sind
export const SLOT_FAMILY: Record<Position, Position[]> = {
  GK: ['GK'], CB: ['CB'], LB: ['LB'], RB: ['RB'],
  CDM: ['CDM', 'CM'], CM: ['CM', 'CDM', 'CAM'], CAM: ['CAM', 'CM'],
  LM: ['LM', 'LW'], RM: ['RM', 'RW'], LW: ['LW', 'LM'], RW: ['RW', 'RM'], ST: ['ST'],
}
export type DraftTarget = { kind: 'slot'; slotId: string; position: Position } | { kind: 'bench'; group: BenchGroup }

/** Liefert Kandidatenstufen in Prioritätsreihenfolge (ohne Zufall). */
export function candidateTiers(target: DraftTarget, players: readonly Player[]): Player[][] {
  if (target.kind === 'bench') {
    const group = BENCH_GROUPS[target.group]
    return [players.filter((p) => group.includes(p.positions[0]!))]
  }
  const tier1 = players.filter((p) => p.positions.includes(target.position))
  const family = SLOT_FAMILY[target.position]
  const tier2 = players.filter((p) => !p.positions.includes(target.position) && p.positions.some((x) => family.includes(x)))
  return [tier1, tier2]
}
