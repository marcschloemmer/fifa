import { describe, expect, it } from 'vitest'
import { chooseFormation, createDraft } from '../draft/engine.ts'
import type { DraftConfig, DraftState } from '../draft/engine.ts'
import { turnOrder } from './turnOrder.ts'

const config: DraftConfig = { edition: 'fc27', minOverall: 80, includeWomen: false, benchSize: 7, seed: 42 }
const names = ['Anna', 'Ben', 'Cem']

function pastFormations(): DraftState {
  let s = createDraft(config, names)
  while (s.phase === 'formation') s = chooseFormation(s, s.formationOffers[0]!)
  return s
}
const statuses = (s: DraftState) => turnOrder(s).entries.map((e) => e.status)

describe('turnOrder', () => {
  it('Formationsphase: vorwärts, erster erledigt, zweiter dran', () => {
    let s = createDraft(config, names)
    s = chooseFormation(s, s.formationOffers[0]!)
    const t = turnOrder(s)
    expect(t.forward).toBe(true)
    expect(t.entries.map((e) => e.index)).toEqual([0, 1, 2])
    expect(statuses(s)).toEqual(['done', 'active', 'waiting'])
  })
  it('Runde 1: vorwärts, erster aktiv', () => {
    const s = pastFormations()
    const t = turnOrder(s)
    expect(t.forward).toBe(true)
    expect(t.entries.map((e) => e.index)).toEqual([0, 1, 2])
    expect(statuses(s)).toEqual(['active', 'waiting', 'waiting'])
  })
  it('Runde 2: rückwärts, Status folgt der umgekehrten Reihenfolge', () => {
    const s = { ...pastFormations(), round: 2, turn: 1 }
    const t = turnOrder(s)
    expect(t.forward).toBe(false)
    expect(t.entries.map((e) => e.index)).toEqual([2, 1, 0])
    expect(t.entries.map((e) => e.status)).toEqual(['done', 'active', 'waiting'])
  })
  it('Beendet: alle erledigt', () => {
    const s: DraftState = { ...pastFormations(), phase: 'finished' }
    expect(statuses(s)).toEqual(['done', 'done', 'done'])
  })
})
