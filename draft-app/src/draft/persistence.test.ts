import { describe, expect, it } from 'vitest'
import { createDraft } from './engine.ts'
import { STORAGE_KEY, clearSession, loadSession, saveSession } from './persistence.ts'

function fakeStorage(): Storage {
  const m = new Map<string, string>()
  return {
    get length() { return m.size },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => { m.delete(k) },
    setItem: (k, v) => { m.set(k, v) },
  }
}

const config = { edition: 'fc27', minOverall: 80, includeWomen: false, benchSize: 7, seed: 1 }

describe('persistence', () => {
  it('Roundtrip', () => {
    const st = fakeStorage()
    const s = { current: createDraft(config, ['A', 'B']), past: [] }
    saveSession(st, s)
    expect(loadSession(st)).toEqual(s)
    clearSession(st)
    expect(loadSession(st)).toBeNull()
  })
  it('kaputtes JSON und falsche Version → null', () => {
    const st = fakeStorage()
    st.setItem(STORAGE_KEY, '{kaputt')
    expect(loadSession(st)).toBeNull()
    const cur = createDraft(config, ['A', 'B'])
    st.setItem(STORAGE_KEY, JSON.stringify({ current: { ...cur, version: 2 }, past: [] }))
    expect(loadSession(st)).toBeNull()
  })
  it('Quota-Fehler → nur current speichern', () => {
    const st = fakeStorage()
    const real = st.setItem
    let first = true
    st.setItem = (k, v) => {
      if (first) { first = false; const e = new Error('full'); e.name = 'QuotaExceededError'; throw e }
      real(k, v)
    }
    const cur = createDraft(config, ['A', 'B'])
    saveSession(st, { current: cur, past: [cur] })
    expect(loadSession(st)).toEqual({ current: cur, past: [] })
  })
})
