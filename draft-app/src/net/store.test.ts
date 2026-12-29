import { describe, expect, it } from 'vitest'
import type { DraftConfig } from '../draft/engine.ts'
import { claimSeat, createRoom } from './room.ts'
import type { Room } from './room.ts'
import { memoryStore } from './store.ts'

const config: DraftConfig = { edition: 'fc27', minOverall: 80, includeWomen: false, benchSize: 7, seed: 42, jokers: 1 }
const room = () => createRoom({ config, seatCount: 3, creatorName: 'Anna', creatorToken: 't0', now: 1 })

describe('memoryStore', () => {
  it('create, subscribe und update benachrichtigen mit Kopien', async () => {
    const store = memoryStore()
    const seen: (Room | null)[] = []
    const off = store.subscribe('raum12345', (r) => seen.push(r))
    expect(seen).toEqual([null])
    await store.create('raum12345', room())
    expect(seen[1]?.seats['0']?.name).toBe('Anna')
    const updated = await store.update('raum12345', (r) => claimSeat(r, 'Ben', 't1', 2))
    expect(updated.seats['1']?.name).toBe('Ben')
    expect(seen).toHaveLength(3)
    expect(seen[2]).not.toBe(seen[1])
    off()
    await store.update('raum12345', (r) => claimSeat(r, 'Cem', 't2', 3))
    expect(seen).toHaveLength(3)
  })
  it('Fehler in fn schreibt nichts', async () => {
    const store = memoryStore()
    await store.create('raum12345', room())
    await expect(store.update('raum12345', () => { throw new Error('kaputt') })).rejects.toThrow('kaputt')
    let latest: Room | null = null
    store.subscribe('raum12345', (r) => { latest = r })
    expect(latest).toEqual(room())
  })
  it('doppeltes create und fehlender Raum → Fehler', async () => {
    const store = memoryStore()
    await store.create('raum12345', room())
    await expect(store.create('raum12345', room())).rejects.toThrow()
    await expect(store.update('fehltxxxx', (r) => r)).rejects.toThrow('Raum nicht gefunden.')
  })
})
