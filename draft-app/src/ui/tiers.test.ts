import { describe, expect, it } from 'vitest'
import { isWalkout, ratingTier, tierClasses } from './tiers.ts'

describe('ratingTier', () => {
  it.each([
    [74, 'bronze'], [75, 'silver'], [79, 'silver'], [80, 'gold'],
    [85, 'gold'], [86, 'rare'], [89, 'rare'], [90, 'icon'], [99, 'icon'],
  ] as const)('overall %i -> %s', (o, t) => {
    expect(ratingTier(o)).toBe(t)
  })
  it('isWalkout ab 86', () => {
    expect(isWalkout(85)).toBe(false)
    expect(isWalkout(86)).toBe(true)
  })
  it('liefert Klassen für jede Stufe', () => {
    for (const t of ['bronze', 'silver', 'gold', 'rare', 'icon'] as const) expect(tierClasses(t)).toContain('bg-gradient')
  })
})
