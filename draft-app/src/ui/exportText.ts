import type { Player } from '../data/types.ts'
import { getFormation } from '../draft/formations.ts'
import { startingXiAverage } from '../draft/engine.ts'
import type { Participant } from '../draft/engine.ts'

export function teamToText(p: Participant, byId: Map<string, Player>, formationName: string): string {
  const lines = [`🏆 ${p.name} – ${formationName} – Ø ${startingXiAverage(p, byId)}`]
  if (p.formationId) {
    for (const slot of getFormation(p.formationId).slots) {
      const pl = byId.get(p.lineup[slot.id] ?? '')
      lines.push(`${slot.position.padEnd(3)} ${pl ? `${pl.name} (${pl.overall})` : '–'}`)
    }
  }
  const bench = p.bench.map((id) => byId.get(id)).filter((x): x is Player => !!x)
  lines.push(`Bank: ${bench.map((b) => `${b.name} (${b.overall})`).join(', ') || '–'}`)
  return lines.join('\n')
}

export function allTeamsToText(
  participants: Participant[], byId: Map<string, Player>, editionLabel: string, date: Date = new Date(),
): string {
  const head = `FC Draft – ${editionLabel} – ${date.toLocaleDateString('de-DE')}`
  const teams = participants.map((p) =>
    teamToText(p, byId, p.formationId ? getFormation(p.formationId).name : '–'))
  return [head, ...teams].join('\n\n')
}
