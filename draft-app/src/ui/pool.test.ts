import { describe, expect, it } from 'vitest'
import { makePlayers } from '../draft/testPlayers.ts'
import { poolStats } from './pool.ts'

describe('poolStats', () => {
  const players = makePlayers({ perPosition: { GK: 5 }, women: 4 })
  it('zählt den kleinsten Positionspool', () => {
    const s = poolStats(players, 70, false)
    expect(s.smallest).toEqual({ position: 'GK', count: 5 })
    expect(s.total).toBe(11 * 60 + 5)
  })
  it('Spielerinnen nur wenn erlaubt', () => {
    expect(poolStats(players, 70, true).total).toBe(11 * 60 + 5 + 4)
  })
  it('Mindest-Rating filtert', () => {
    expect(poolStats(players, 93, false).total).toBe(0)
  })
})
