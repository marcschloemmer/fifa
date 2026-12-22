import { describe, expect, it } from 'vitest'
import { isBigWalkout, isWalkout, ratingTier, tierClasses } from './tiers.ts'

describe('ratingTier', () => {
  it.each([
    [60, 'bronze'], [64, 'bronze'], [65, 'silver'], [74, 'silver'],
    [75, 'gold'], [80, 'gold'], [85, 'gold'], [86, 'rare'], [99, 'rare'],
  ] as const)('overall %i -> %s', (o, t) => {
    expect(ratingTier(o)).toBe(t)
  })
  it('isWalkout ab 86', () => {
    expect(isWalkout(85)).toBe(false)
    expect(isWalkout(86)).toBe(true)
  })
  it('isBigWalkout ab 90', () => {
    expect(isBigWalkout(89)).toBe(false)
    expect(isBigWalkout(90)).toBe(true)
  })
  it('liefert Klassen für jede Stufe', () => {
    for (const t of ['bronze', 'silver', 'gold', 'rare'] as const) expect(tierClasses(t)).toContain('bg-gradient')
  })
})
