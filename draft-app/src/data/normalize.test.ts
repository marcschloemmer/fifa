import { describe, expect, it } from 'vitest'
import { imageUrl, parsePositions } from './normalize.ts'
import { EA_IMAGE_TEMPLATE, mapEaRow } from './mappings/ea.ts'
import { mapFc26Row } from './mappings/fc26.ts'

const mbappe = {
  player_id: '231747', common_name: '', first_name: 'Kylian', last_name: 'Mbappé', overall_rating: '91',
  position: 'ST', alternate_positions: 'LW', club: 'Real Madrid', league: 'LALIGA EA SPORTS',
  nationality: 'France', gender: "Men's Football", pace: '97', shooting: '90', passing: '80',
  dribbling: '92', defending: '36', physicality: '77', weak_foot: '4', skill_moves: '5',
}

describe('parsePositions', () => {
  it('Haupt- plus Alternativposition', () => expect(parsePositions('ST', 'LW')).toEqual(['ST', 'LW']))
  it('leerzeichengetrennte Alternativen', () => expect(parsePositions('CM', 'CAM ST')).toEqual(['CM', 'CAM', 'ST']))
  it('Aliase', () => expect(parsePositions('LWB', 'CF')).toEqual(['LB', 'ST']))
  it('Duplikate', () => expect(parsePositions('ST', 'ST, CF')).toEqual(['ST']))
  it('Unbekanntes', () => expect(parsePositions('XX', '')).toEqual([]))
})

describe('mapEaRow', () => {
  it('Mbappé', () => {
    const p = mapEaRow(mbappe)!
    expect(p.name).toBe('Mbappé')
    expect(p.fullName).toBe('Kylian Mbappé')
    expect(p.positions).toEqual(['ST', 'LW'])
    expect(p.gender).toBe('M')
    expect(p.gk).toBeNull()
    expect(p.face?.pac).toBe(97)
  })
  it('Torwart: spd aus defending', () => {
    const p = mapEaRow({ ...mbappe, position: 'GK', alternate_positions: '', pace: '87', defending: '46', goalkeeping_diving: '87' })!
    expect(p.face).toBeNull()
    expect(p.gk?.div).toBe(87)
    expect(p.gk?.spd).toBe(46)
  })
  it('Frauen', () => {
    const p = mapEaRow({ ...mbappe, gender: "Women's Football", common_name: 'Alexia Putellas' })!
    expect(p.gender).toBe('W')
    expect(p.name).toBe('Alexia Putellas')
  })
  it('zu niedriges Overall', () => expect(mapEaRow({ ...mbappe, overall_rating: '69' })).toBeNull())
  it('leere ID', () => expect(mapEaRow({ ...mbappe, player_id: '' })).toBeNull())
})

describe('imageUrl', () => {
  it('ersetzt {id}', () => expect(imageUrl(EA_IMAGE_TEMPLATE, '231747')).toMatch(/\/p231747\.png$/))
  it('null-Template', () => expect(imageUrl(null, '1')).toBeNull())
})

describe('mapFc26Row', () => {
  const row = {
    id: '231747', overallRating: '91', firstName: 'Kylian', lastName: 'Mbappé', commonName: '',
    position: 'ST', alternatePositions: 'LW,LM', nationality: 'France', team: 'Real Madrid',
    leagueName: 'LALIGA EA SPORTS', skillMoves: '5', weakFootAbility: '4', pac: '97',
  }
  it('Mbappé', () => {
    const p = mapFc26Row(row)!
    expect(p.positions).toEqual(['ST', 'LW', 'LM'])
    expect(p.club).toBe('Real Madrid')
    expect(p.gender).toBe('M')
    expect(p.face?.pac).toBe(97)
  })
  it('Torwart', () => {
    const p = mapFc26Row({
      position: 'GK', pac: '90', def: '52', gkDiving: '90', gkHandling: '83', gkKicking: '70',
      gkReflexes: '90', gkPositioning: '87', overallRating: '89', id: '230621',
      firstName: 'Gianluigi', lastName: 'Donnarumma',
    })!
    expect(p.gk).toEqual({ div: 90, han: 83, kic: 70, ref: 90, spd: 52, pos: 87 })
    expect(p.face).toBeNull()
  })
})
