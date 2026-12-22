import type { DraftSession } from './engine.ts'

export const STORAGE_KEY = 'fc-draft:session:v1'

export function saveSession(storage: Storage, s: DraftSession): void {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch (e) {
    if (e instanceof Error && e.name === 'QuotaExceededError') {
      storage.setItem(STORAGE_KEY, JSON.stringify({ current: s.current, past: [] }))
    } else throw e
  }
}

export function loadSession(storage: Storage): DraftSession | null {
  const raw = storage.getItem(STORAGE_KEY)
  if (raw === null) return null
  try {
    const parsed = JSON.parse(raw) as Partial<DraftSession> | null
    if (!parsed || typeof parsed !== 'object' || !parsed.current || parsed.current.version !== 1) return null
    return { current: parsed.current, past: Array.isArray(parsed.past) ? parsed.past : [] }
  } catch {
    return null
  }
}

export function clearSession(storage: Storage): void {
  storage.removeItem(STORAGE_KEY)
}
