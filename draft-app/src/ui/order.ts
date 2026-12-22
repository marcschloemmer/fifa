import { shuffle } from '../draft/rng.ts'

/** FNV-1a über die kommagetrennten IDs (deterministisch, uint32). */
export function hashIds(ids: string[]): number {
  let h = 0x811c9dc5
  for (const ch of ids.join(',')) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Anzeige-Reihenfolge der Angebote: gemischt, aber pro Angebot stabil (auch nach Reload). */
export function displayOrder<T extends { id: string }>(offers: readonly T[]): T[] {
  return shuffle(offers, hashIds(offers.map((p) => p.id)))[0]
}
