import { POSITIONS } from '../data/types.ts'
import type { Player, Position } from '../data/types.ts'

export interface MakePlayersOpts {
  /** Anzahl Männer pro Position (Standard 60). */
  perPosition?: Partial<Record<Position, number>>
  /** Anzahl Frauen (Standard 10). */
  women?: number
}

function make(id: string, pos: Position, overall: number, gender: 'M' | 'W'): Player {
  return {
    id, name: id, fullName: id, overall, positions: [pos], club: 'Test FC', league: 'Test League',
    nation: 'Testland', gender, weakFoot: 3, skillMoves: 3, face: null, gk: null,
  }
}

/** Deterministische Fixture-Spieler: overall = 75 + (i % 18). */
export function makePlayers(opts: MakePlayersOpts = {}): Player[] {
  const out: Player[] = []
  for (const pos of POSITIONS) {
    const n = opts.perPosition?.[pos] ?? 60
    for (let i = 0; i < n; i++) out.push(make(`${pos}-${i}`, pos, 75 + (i % 18), 'M'))
  }
  for (let i = 0; i < (opts.women ?? 10); i++) out.push(make(`W-${i}`, 'CM', 85, 'W'))
  return out
}
