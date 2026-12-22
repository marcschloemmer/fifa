import { POSITIONS } from './types.ts'
import type { Position } from './types.ts'

export const POSITION_ALIASES: Record<string, Position> = {
  LWB: 'LB', RWB: 'RB', LCB: 'CB', RCB: 'CB', CF: 'ST', LS: 'ST', RS: 'ST',
  LF: 'LW', RF: 'RW', LCM: 'CM', RCM: 'CM', LDM: 'CDM', RDM: 'CDM', LAM: 'CAM', RAM: 'CAM',
}

export const MIN_EXPORT_OVERALL = 70

const POSITION_SET: ReadonlySet<string> = new Set(POSITIONS)

export function parsePositions(primary: string, alternates: string): Position[] {
  const tokens = `${primary ?? ''} ${alternates ?? ''}`
    .split(/[\s,;|/]+/)
    .map((t) => t.trim().toUpperCase())
    .filter(Boolean)
  const result: Position[] = []
  for (const t of tokens) {
    const pos = POSITION_SET.has(t) ? (t as Position) : POSITION_ALIASES[t]
    if (pos && !result.includes(pos)) result.push(pos)
  }
  return result
}

export function toInt(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) ? Math.trunc(v) : null
  if (typeof v !== 'string') return null
  const s = v.trim()
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? Math.trunc(n) : null
}

export function imageUrl(template: string | null, id: string): string | null {
  return template === null ? null : template.replace('{id}', id)
}
