import type { Room } from './room.ts'

// Speicher-Schnittstelle für Räume: memoryStore (Tests) und firebaseStore (Produktion)
export interface RoomStore {
  subscribe(roomId: string, cb: (room: Room | null) => void): () => void
  create(roomId: string, room: Room): Promise<void>                     // Fehler, wenn schon vorhanden
  update(roomId: string, fn: (room: Room) => Room): Promise<Room>       // atomar; Fehler in fn → nichts geschrieben
}

export function memoryStore(): RoomStore {
  const rooms = new Map<string, Room>()
  const subs = new Map<string, Set<(room: Room | null) => void>>()

  const emit = (roomId: string) => {
    const r = rooms.get(roomId)
    for (const cb of subs.get(roomId) ?? []) cb(r ? structuredClone(r) : null)
  }

  return {
    subscribe(roomId, cb) {
      let set = subs.get(roomId)
      if (!set) { set = new Set(); subs.set(roomId, set) }
      set.add(cb)
      const r = rooms.get(roomId)
      cb(r ? structuredClone(r) : null)
      return () => { subs.get(roomId)?.delete(cb) }
    },
    async create(roomId, room) {
      if (rooms.has(roomId)) throw new Error('Raumcode schon vergeben.')
      rooms.set(roomId, structuredClone(room))
      emit(roomId)
    },
    async update(roomId, fn) {
      const cur = rooms.get(roomId)
      if (!cur) throw new Error('Raum nicht gefunden.')
      const next = fn(structuredClone(cur))
      rooms.set(roomId, structuredClone(next))
      emit(roomId)
      return structuredClone(next)
    },
  }
}
