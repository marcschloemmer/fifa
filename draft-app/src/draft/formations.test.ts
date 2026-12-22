import { describe, expect, it } from 'vitest'
import { FORMATIONS, getFormation } from './formations.ts'

describe('formations', () => {
  it('29 Formationen, Namen und IDs eindeutig', () => {
    expect(FORMATIONS).toHaveLength(29)
    expect(new Set(FORMATIONS.map((f) => f.name)).size).toBe(29)
    expect(new Set(FORMATIONS.map((f) => f.id)).size).toBe(29)
    expect(getFormation('4-3-3-v2').name).toBe('4-3-3 (2)')
  })
  it('11 Slots, genau 1 GK, Slot-IDs eindeutig', () => {
    for (const f of FORMATIONS) {
      expect(f.slots, f.name).toHaveLength(11)
      expect(f.slots.filter((s) => s.position === 'GK'), f.name).toHaveLength(1)
      expect(new Set(f.slots.map((s) => s.id)).size, f.name).toBe(11)
    }
  })
  it('Koordinaten in [0,100], Außenpositionen links/rechts', () => {
    for (const f of FORMATIONS) {
      for (const s of f.slots) {
        expect(s.x).toBeGreaterThanOrEqual(0)
        expect(s.x).toBeLessThanOrEqual(100)
        expect(s.y).toBeGreaterThanOrEqual(0)
        expect(s.y).toBeLessThanOrEqual(100)
        if (['LB', 'LM', 'LW'].includes(s.position)) expect(s.x).toBe(10)
        if (['RB', 'RM', 'RW'].includes(s.position)) expect(s.x).toBe(90)
      }
    }
  })
  it('unbekannte ID wirft', () => {
    expect(() => getFormation('unbekannt')).toThrow()
  })
})
