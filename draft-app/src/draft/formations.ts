import type { Position } from '../data/types.ts'

export interface FormationSlot { id: string; position: Position; x: number; y: number } // x,y in Prozent
export interface Formation { id: string; name: string; rows: Position[][]; slots: FormationSlot[] }

const LEFT: Position[] = ['LB', 'LM', 'LW']
const RIGHT: Position[] = ['RB', 'RM', 'RW']

function parseRows(spec: string): Position[][] {
  return spec.split('/').map((row) => row.trim().split(/\s+/) as Position[])
}

function buildFormation(name: string, spec: string): Formation {
  const rows = parseRows(spec)
  const id = name.replace(/ \((\d+)\)$/, '-v$1')

  const total = new Map<Position, number>()
  for (const row of rows) for (const p of row) total.set(p, (total.get(p) ?? 0) + 1)
  const seen = new Map<Position, number>()

  const slots: FormationSlot[] = []
  rows.forEach((row, i) => {
    const y = 90 - i * (78 / (rows.length - 1))
    const hasOuter = row.some((p) => LEFT.includes(p) || RIGHT.includes(p))
    const centrals = row.filter((p) => !LEFT.includes(p) && !RIGHT.includes(p))
    let ci = 0
    for (const position of row) {
      const n = (seen.get(position) ?? 0) + 1
      seen.set(position, n)
      const slotId = (total.get(position) ?? 0) > 1 ? `${position}${n}` : position
      let x: number
      if (LEFT.includes(position)) x = 10
      else if (RIGHT.includes(position)) x = 90
      else {
        const c = centrals.length
        if (c === 1) x = 50
        else if (c === 2) x = ci === 0 ? 38 : 62
        else {
          const [lo, hi] = hasOuter ? [30, 70] : [25, 75]
          x = lo + (ci * (hi - lo)) / (c - 1)
        }
        ci++
      }
      slots.push({ id: slotId, position, x, y })
    }
  })
  return { id, name, rows, slots }
}

export const FORMATIONS: Formation[] = [
  buildFormation('3-1-4-2', 'GK / CB CB CB / CDM / LM CM CM RM / ST ST'),
  buildFormation('3-4-1-2', 'GK / CB CB CB / LM CM CM RM / CAM / ST ST'),
  buildFormation('3-4-2-1', 'GK / CB CB CB / LM CM CM RM / CAM CAM / ST'),
  buildFormation('3-4-3', 'GK / CB CB CB / LM CM CM RM / LW ST RW'),
  buildFormation('3-5-2', 'GK / CB CB CB / CDM CDM / LM CAM RM / ST ST'),
  buildFormation('4-1-2-1-2', 'GK / LB CB CB RB / CDM / CM CM / CAM / ST ST'),
  buildFormation('4-1-2-1-2 (2)', 'GK / LB CB CB RB / CDM / LM RM / CAM / ST ST'),
  buildFormation('4-1-3-2', 'GK / LB CB CB RB / CDM / LM CM RM / ST ST'),
  buildFormation('4-1-4-1', 'GK / LB CB CB RB / CDM / LM CM CM RM / ST'),
  buildFormation('4-2-1-3', 'GK / LB CB CB RB / CDM CDM / CAM / LW ST RW'),
  buildFormation('4-2-2-2', 'GK / LB CB CB RB / CDM CDM / CAM CAM / ST ST'),
  buildFormation('4-2-3-1', 'GK / LB CB CB RB / CDM CDM / CAM CAM CAM / ST'),
  buildFormation('4-2-3-1 (2)', 'GK / LB CB CB RB / CDM CDM / LM CAM RM / ST'),
  buildFormation('4-2-4', 'GK / LB CB CB RB / CM CM / LW ST ST RW'),
  buildFormation('4-3-1-2', 'GK / LB CB CB RB / CM CM CM / CAM / ST ST'),
  buildFormation('4-3-2-1', 'GK / LB CB CB RB / CM CM CM / CAM CAM / ST'),
  buildFormation('4-3-3', 'GK / LB CB CB RB / CM CM CM / LW ST RW'),
  buildFormation('4-3-3 (2)', 'GK / LB CB CB RB / CDM / CM CM / LW ST RW'),
  buildFormation('4-3-3 (3)', 'GK / LB CB CB RB / CDM CDM / CM / LW ST RW'),
  buildFormation('4-3-3 (4)', 'GK / LB CB CB RB / CM CM / CAM / LW ST RW'),
  buildFormation('4-4-1-1', 'GK / LB CB CB RB / LM CM CM RM / CAM / ST'),
  buildFormation('4-4-2', 'GK / LB CB CB RB / LM CM CM RM / ST ST'),
  buildFormation('4-4-2 (2)', 'GK / LB CB CB RB / LM CDM CDM RM / ST ST'),
  buildFormation('4-5-1', 'GK / LB CB CB RB / CM / LM CAM CAM RM / ST'),
  buildFormation('4-5-1 (2)', 'GK / LB CB CB RB / LM CM CM CM RM / ST'),
  buildFormation('5-2-1-2', 'GK / LB CB CB CB RB / CM CM / CAM / ST ST'),
  buildFormation('5-2-3', 'GK / LB CB CB CB RB / CM CM / LW ST RW'),
  buildFormation('5-3-2', 'GK / LB CB CB CB RB / CM CDM CM / ST ST'),
  buildFormation('5-4-1', 'GK / LB CB CB CB RB / LM CM CM RM / ST'),
]

export function getFormation(id: string): Formation {
  const f = FORMATIONS.find((x) => x.id === id)
  if (!f) throw new Error(`Unbekannte Formation: ${id}`)
  return f
}
