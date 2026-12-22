// mulberry32 — reine Funktionen, der Zustand ist eine uint32-Zahl
export function nextRandom(state: number): [value: number, nextState: number] {
  const t = (state + 0x6d2b79f5) >>> 0
  let r = Math.imul(t ^ (t >>> 15), t | 1)
  r ^= r + Math.imul(r ^ (r >>> 7), r | 61)
  return [((r ^ (r >>> 14)) >>> 0) / 4294967296, t]
}

/** Korrekter Fisher-Yates-Shuffle (j = floor(r * (i + 1))). */
export function shuffle<T>(items: readonly T[], state: number): [T[], number] {
  const out = [...items]
  let s = state
  for (let i = out.length - 1; i > 0; i--) {
    const [r, next] = nextRandom(s)
    s = next
    const j = Math.floor(r * (i + 1))
    const tmp = out[i]!
    out[i] = out[j]!
    out[j] = tmp
  }
  return [out, s]
}

/** k verschiedene Elemente (min(k, Länge)). */
export function sample<T>(items: readonly T[], k: number, state: number): [T[], number] {
  const [shuffled, s] = shuffle(items, state)
  return [shuffled.slice(0, Math.max(0, Math.min(k, shuffled.length))), s]
}
