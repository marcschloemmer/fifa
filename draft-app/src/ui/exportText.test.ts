import { describe, expect, it } from 'vitest'
import { getFormation } from '../draft/formations.ts'
import { makePlayers } from '../draft/testPlayers.ts'
import type { Participant } from '../draft/engine.ts'
import { allTeamsToText, teamToText } from './exportText.ts'

const players = makePlayers()
const byId = new Map(players.map((p) => [p.id, p]))
const f = getFormation('4-3-3')
const lineup: Record<string, string> = {}
const counters: Record<string, number> = {}
for (const s of f.slots) {
  const i = counters[s.position] = (counters[s.position] ?? -1) + 1
  lineup[s.id] = `${s.position}-${i}`
}
const team: Participant = { id: 'p1', name: 'Marc', formationId: f.id, lineup, bench: ['GK-30', 'ST-31'] }

describe('teamToText', () => {
  const lines = teamToText(team, byId, f.name).split('\n')
  it('erste Zeile', () => {
    const avg = Math.round((Object.values(lineup).reduce((a, id) => a + byId.get(id)!.overall, 0) / 11) * 10) / 10
    expect(lines[0]).toBe(`🏆 Marc – 4-3-3 – Ø ${avg}`)
  })
  it('11 Positionszeilen + 1 Bankzeile', () => {
    expect(lines).toHaveLength(13)
    expect(lines[12]!.startsWith('Bank: ')).toBe(true)
    expect(lines[1]).toMatch(/^GK /)
  })
  it('allTeamsToText mit Kopfzeile', () => {
    const t = allTeamsToText([team, team], byId, 'EA SPORTS FC 27', new Date(2026, 11, 22))
    expect(t.startsWith('FC Draft – EA SPORTS FC 27 – 22.12.2026\n\n🏆 Marc')).toBe(true)
    expect(t.split('\n\n')).toHaveLength(3)
  })
})
