import { describe, expect, it } from 'vitest'
import { displayOrder } from './order.ts'

const offers = ['a', 'b', 'c', 'd', 'e'].map((id, i) => ({ id, overall: 90 - i }))

describe('displayOrder', () => {
  it('ist deterministisch', () => {
    expect(displayOrder(offers)).toEqual(displayOrder(offers))
  })
  it('ist eine Permutation der Eingabe', () => {
    expect(displayOrder(offers).map((p) => p.id).sort()).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
  it('ist für die Fixture nicht nach Overall absteigend sortiert', () => {
    const o = displayOrder(offers).map((p) => p.overall)
    expect(o).not.toEqual([...o].sort((a, b) => b - a))
  })
})
