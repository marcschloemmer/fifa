import { describe, expect, it } from 'vitest'
import type { Player, Position } from '../data/types.ts'
import { candidateTiers } from './eligibility.ts'
import { makePlayers } from './testPlayers.ts'

const mk = (id: string, ...positions: Position[]): Player => ({ ...makePlayers({ women: 0 })[0]!, id, positions })

describe('candidateTiers', () => {
  it('Slot CDM: 2 exakte, CM in Stufe 2', () => {
    const players = [mk('a', 'CDM'), mk('b', 'CDM'), ...Array.from({ length: 10 }, (_, i) => mk(`cm${i}`, 'CM'))]
    const [t1, t2] = candidateTiers({ kind: 'slot', slotId: 'CDM1', position: 'CDM' }, players)
    expect(t1).toHaveLength(2)
    expect(t2).toHaveLength(10)
    expect(t2!.every((p) => p.positions[0] === 'CM')).toBe(true)
  })
  it('Bank ATT nur Hauptposition LW/RW/ST', () => {
    const players = [mk('a', 'CM', 'ST'), mk('b', 'ST'), mk('c', 'LW'), mk('d', 'RW', 'CAM'), mk('e', 'CB')]
    const [t1] = candidateTiers({ kind: 'bench', group: 'ATT' }, players)
    expect(t1!.map((p) => p.id).sort()).toEqual(['b', 'c', 'd'])
  })
})
