import type { Player } from '../types.ts'
import { parsePositions, toInt, MIN_EXPORT_OVERALL } from '../normalize.ts'

// Nur der FC25-Pfad ist öffentlich erreichbar (FC26/FC27 → 403, Stand 2026-12-22).
// IDs sind editionsübergreifend gleich; neue Spieler ohne FC25-Porträt zeigen die Silhouette.
export const EA_IMAGE_TEMPLATE = 'https://ratings-images-prod.pulse.ea.com/FC25/full/player-portraits/p{id}.png'

const n = (v: string | undefined): number => toInt(v) ?? 0

export function mapEaRow(row: Record<string, string>): Player | null {
  const id = row.player_id?.trim()
  if (!id) return null
  const overall = toInt(row.overall_rating)
  if (overall === null || overall < MIN_EXPORT_OVERALL) return null
  const positions = parsePositions(row.position ?? '', row.alternate_positions ?? '')
  if (positions.length === 0) return null
  const isGk = positions[0] === 'GK'
  return {
    id,
    name: row.common_name || row.last_name || row.first_name || '',
    fullName: row.common_name || [row.first_name, row.last_name].filter(Boolean).join(' '),
    overall,
    positions,
    club: row.club ?? '',
    league: row.league ?? '',
    nation: row.nationality ?? '',
    gender: row.gender?.startsWith('Women') ? 'W' : 'M',
    weakFoot: toInt(row.weak_foot),
    skillMoves: toInt(row.skill_moves),
    face: isGk ? null : {
      pac: n(row.pace), sho: n(row.shooting), pas: n(row.passing),
      dri: n(row.dribbling), def: n(row.defending), phy: n(row.physicality),
    },
    gk: isGk ? {
      div: n(row.goalkeeping_diving), han: n(row.goalkeeping_handling), kic: n(row.goalkeeping_kicking),
      ref: n(row.goalkeeping_reflexes), spd: n(row.defending), pos: n(row.goalkeeping_positioning),
    } : null,
  }
}
