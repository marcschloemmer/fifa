import { describe, expect, it } from 'vitest'
import type { Player } from '../data/types.ts'
import {
  apply, availableTargets, chooseFormation, choosePlayer, chooseTarget, createDraft, currentParticipant,
  currentParticipantIndex, jokersLeft, poolFor, rerollOffers, startingXiAverage, totalRounds, undo,
} from './engine.ts'
import type { DraftConfig, DraftSession, DraftState } from './engine.ts'
import { makePlayers } from './testPlayers.ts'

const config: DraftConfig = { edition: 'fc27', minOverall: 80, includeWomen: false, benchSize: 7, seed: 42 }
const players = makePlayers()
const byId = new Map(players.map((p) => [p.id, p]))

function pastFormations(names: string[], cfg = config): DraftState {
  let s = createDraft(cfg, names)
  while (s.phase === 'formation') s = chooseFormation(s, s.formationOffers[0]!)
  return s
}

describe('createDraft', () => {
  it('deterministisch mit festem Seed, alle Namen, 5 verschiedene Formationen', () => {
    const a = createDraft(config, ['Anna', 'Ben', 'Cem'])
    const b = createDraft(config, ['Anna', 'Ben', 'Cem'])
    expect(a).toEqual(b)
    expect(a.participants.map((p) => p.name).sort()).toEqual(['Anna', 'Ben', 'Cem'])
    expect(new Set(a.formationOffers).size).toBe(5)
  })
  it('leere Namen werden zu "Spieler n"', () => {
    const s = createDraft(config, ['  ', 'Ben'])
    expect(s.participants.map((p) => p.name)).toContain('Spieler 1')
  })
  it('1 oder 11 Namen wirft', () => {
    expect(() => createDraft(config, ['a'])).toThrow()
    expect(() => createDraft(config, Array.from({ length: 11 }, (_, i) => `n${i}`))).toThrow()
  })
})

describe('Formationsphase und Snake', () => {
  it('ungültige Formation wirft, nach N Wahlen Phase target / Runde 1', () => {
    const s = createDraft(config, ['A', 'B', 'C'])
    expect(() => chooseFormation(s, 'gibt-es-nicht')).toThrow()
    const done = pastFormations(['A', 'B', 'C'])
    expect(done.phase).toBe('target')
    expect(done.round).toBe(1)
    expect(done.participants.every((p) => p.formationId)).toBe(true)
  })
  it('Snake-Reihenfolge 0,1,2,2,1,0,0,1,2', () => {
    let s = pastFormations(['A', 'B', 'C'])
    const order: number[] = []
    for (let i = 0; i < 9; i++) {
      order.push(currentParticipantIndex(s))
      s = chooseTarget(s, availableTargets(s)[0]!, players)
      s = choosePlayer(s, s.offers[0]!)
    }
    expect(order).toEqual([0, 1, 2, 2, 1, 0, 0, 1, 2])
  })
})

describe('chooseTarget', () => {
  it('ungültige Ziele werfen', () => {
    let s = pastFormations(['A', 'B'])
    const slot = availableTargets(s)[0]!
    expect(() => chooseTarget(s, { kind: 'bench', group: 'GK' }, players)).toThrow()
    s = chooseTarget(s, slot, players)
    s = choosePlayer(s, s.offers[0]!)
    // gleicher Teilnehmer ist in der nächsten Runde (gerade) erst später dran; direkt belegten Slot prüfen
    const p = currentParticipant(s)
    expect(Object.keys(p.lineup)).toHaveLength(s.participants.indexOf(p) === 0 ? 1 : 0)
    const sSlot = { ...s, participants: s.participants.map((x) => ({ ...x, lineup: { ...x.lineup, [slot.kind === 'slot' ? slot.slotId : '']: 'x' } })) }
    expect(() => chooseTarget(sSlot, slot, players)).toThrow()
    const bank = { ...s, round: 12 }
    expect(() => chooseTarget(bank, slot, players)).toThrow()
  })
  it('Angebote: 5 verschiedene, passend, >= minOverall, nicht gedraftet, keine Frauen', () => {
    let s = pastFormations(['A', 'B'])
    s = { ...s, drafted: ['ST-5', 'ST-6'] }
    const target = availableTargets(s).find((t) => t.kind === 'slot' && t.position === 'ST')!
    s = chooseTarget(s, target, players)
    expect(s.phase).toBe('player')
    expect(new Set(s.offers).size).toBe(5)
    for (const id of s.offers) {
      const p = byId.get(id)!
      expect(p.positions).toContain('ST')
      expect(p.overall).toBeGreaterThanOrEqual(80)
      expect(p.gender).toBe('M')
      expect(s.drafted).not.toContain(id)
    }
  })
  it('Fallback: unter minOverall mit den besten LB auffüllen', () => {
    const thin = makePlayers({ perPosition: { LB: 7 } }) // LB-0..4 = 75..79, LB-5/6 = 80/81
    const s = pastFormations(['A', 'B'])
    const target = availableTargets(s).find((t) => t.kind === 'slot' && t.position === 'LB')!
    const o = chooseTarget(s, target, thin)
    expect(o.offers).toHaveLength(5)
    expect(o.offers).toContain('LB-5')
    expect(o.offers).toContain('LB-6')
    expect(o.offers.filter((id) => ['LB-4', 'LB-3', 'LB-2'].includes(id))).toHaveLength(3)
  })
  it('keine Spieler → Fehler', () => {
    const s = pastFormations(['A', 'B'])
    expect(() => chooseTarget(s, availableTargets(s)[0]!, [])).toThrow('Keine passenden Spieler mehr verfügbar')
  })
})

describe('choosePlayer', () => {
  it('fremde ID wirft, gültige ID füllt Lineup und drafted', () => {
    let s = pastFormations(['A', 'B'])
    s = chooseTarget(s, availableTargets(s)[0]!, players)
    expect(() => choosePlayer(s, 'nope')).toThrow()
    const id = s.offers[2]!
    const idx = currentParticipantIndex(s)
    const next = choosePlayer(s, id)
    expect(Object.values(next.participants[idx]!.lineup)).toEqual([id])
    expect(next.drafted).toEqual([id])
    expect(next.offers).toEqual([])
  })
})

describe('Joker', () => {
  const jcfg = { ...config, jokers: 1 }
  function inPack(cfg: DraftConfig = jcfg): DraftState {
    const s = pastFormations(['A', 'B'], cfg)
    return chooseTarget(s, availableTargets(s)[0]!, players)
  }
  it('rerollOffers liefert 5 neue, disjunkte Angebote und zählt den Joker', () => {
    const s = inPack()
    const idx = currentParticipantIndex(s)
    const next = rerollOffers(s, players)
    expect(next.phase).toBe('player')
    expect(next.offers).toHaveLength(5)
    expect(next.offers.filter((id) => s.offers.includes(id))).toEqual([])
    expect(next.participants[idx]!.jokersUsed).toBe(1)
    expect(next.drafted).toEqual(s.drafted)
  })
  it('zweiter Joker wirft', () => {
    const next = rerollOffers(inPack(), players)
    expect(() => rerollOffers(next, players)).toThrow('Kein Joker mehr übrig.')
  })
  it('ohne jokers in der Config wirft', () => {
    expect(() => rerollOffers(inPack(config), players)).toThrow('Kein Joker mehr übrig.')
  })
  it('falsche Phase wirft', () => {
    const s = pastFormations(['A', 'B'], jcfg)
    expect(() => rerollOffers(s, players)).toThrow()
  })
  it('deterministisch', () => {
    expect(rerollOffers(inPack(), players).offers).toEqual(rerollOffers(inPack(), players).offers)
  })
  it('verworfene Spieler gelten nicht als gedraftet', () => {
    const s = inPack()
    const next = choosePlayer(rerollOffers(s, players), rerollOffers(s, players).offers[0]!)
    expect(next.drafted.some((id) => s.offers.includes(id))).toBe(false)
  })
  it('jokersLeft nie negativ', () => {
    const s = inPack()
    const p = currentParticipant(s)
    expect(jokersLeft(s, p)).toBe(1)
    expect(jokersLeft(s, { ...p, jokersUsed: 5 })).toBe(0)
    expect(jokersLeft({ ...s, config }, p)).toBe(0)
  })
})

describe('Komplettsimulation', () => {
  it('4 Teilnehmer, 18 Runden → finished', () => {
    let s = pastFormations(['A', 'B', 'C', 'D'])
    expect(totalRounds(s)).toBe(18)
    let moves = 0
    while (s.phase !== 'finished') {
      s = chooseTarget(s, availableTargets(s)[0]!, players)
      s = choosePlayer(s, s.offers[0]!)
      moves++
    }
    expect(moves).toBe(72)
    for (const p of s.participants) {
      expect(Object.keys(p.lineup)).toHaveLength(11)
      expect(p.bench).toHaveLength(7)
    }
    expect(s.drafted).toHaveLength(72)
    expect(new Set(s.drafted).size).toBe(72)
    expect(poolFor(s, players).length).toBeGreaterThan(0)
  })
})

describe('undo', () => {
  it('stellt vorherigen Zustand wieder her, past auf 30 begrenzt', () => {
    const a = createDraft(config, ['A', 'B'])
    const b = chooseFormation(a, a.formationOffers[0]!)
    const s1 = apply({ current: a, past: [] }, b)
    expect(undo(s1).current).toEqual(a)
    expect(undo({ current: a, past: [] })).toEqual({ current: a, past: [] })
    let s: DraftSession = { current: a, past: [] }
    for (let i = 0; i < 40; i++) s = apply(s, { ...a, turn: i })
    expect(s.past).toHaveLength(30)
    expect(s.past[0]!.turn).toBe(9)
  })
})

describe('startingXiAverage', () => {
  it('Durchschnitt 80/85 → 82.5', () => {
    const m = new Map<string, Player>([['x', { ...players[0]!, overall: 80 }], ['y', { ...players[0]!, overall: 85 }]])
    const p = { id: 'p1', name: 'A', formationId: null, lineup: { GK: 'x', ST: 'y' }, bench: [] }
    expect(startingXiAverage(p, m)).toBe(82.5)
    expect(startingXiAverage({ ...p, lineup: {} }, m)).toBe(0)
  })
})
