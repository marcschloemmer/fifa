import type { Player } from '../types.ts'
import { parsePositions, toInt, MIN_EXPORT_OVERALL } from '../normalize.ts'

const n = (v: string | undefined): number => toInt(v) ?? 0

export function mapFc26Row(row: Record<string, string>): Player | null {
  const id = row.id?.trim()
  if (!id) return null
  const overall = toInt(row.overallRating)
  if (overall === null || overall < MIN_EXPORT_OVERALL) return null
  const positions = parsePositions(row.position ?? '', row.alternatePositions ?? '')
  if (positions.length === 0) return null
  const isGk = positions[0] === 'GK'
  return {
    id,
    name: row.commonName || row.lastName || row.firstName || '',
    fullName: row.commonName || [row.firstName, row.lastName].filter(Boolean).join(' '),
    overall,
    positions,
    club: row.team ?? '',
    league: row.leagueName ?? '',
    nation: row.nationality ?? '',
    gender: 'M',
    weakFoot: toInt(row.weakFootAbility),
    skillMoves: toInt(row.skillMoves),
    face: isGk ? null : {
      pac: n(row.pac), sho: n(row.sho), pas: n(row.pas), dri: n(row.dri), def: n(row.def), phy: n(row.phy),
    },
    gk: isGk ? {
      div: n(row.gkDiving), han: n(row.gkHandling), kic: n(row.gkKicking),
      ref: n(row.gkReflexes), spd: n(row.def), pos: n(row.gkPositioning),
    } : null,
  }
}
