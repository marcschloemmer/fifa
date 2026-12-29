import { initializeApp } from 'firebase/app'
import { getAuth, signInAnonymously } from 'firebase/auth'
import type { Auth } from 'firebase/auth'
import { getDatabase, onValue, ref, runTransaction } from 'firebase/database'
import type { Database } from 'firebase/database'
import { firebaseConfig } from './firebaseConfig.ts'
import type { Room, Seat } from './room.ts'
import type { RoomStore } from './store.ts'

// Firebase Realtime Database als RoomStore (anonyme Anmeldung, Raum unter rooms/<id>)

let fb: { auth: Auth; db: Database } | null = null
let authPromise: Promise<void> | null = null
let instance: RoomStore | null = null

function init(): { auth: Auth; db: Database } {
  if (!fb) {
    const app = initializeApp(firebaseConfig)
    fb = { auth: getAuth(app), db: getDatabase(app) }
  }
  return fb
}

function ensureAuth(): Promise<void> {
  const { auth } = init()
  if (auth.currentUser) return Promise.resolve()
  if (!authPromise) {
    authPromise = signInAnonymously(auth).then(() => undefined, (e: unknown) => {
      authPromise = null
      throw e
    })
  }
  return authPromise
}

// Realtime Database liefert leere Objekte/null-Felder nicht zurück und macht aus
// Objekten mit Schlüsseln '0','1',… ggf. Arrays (mit null-Lücken)
function normalizeSeats(seats: unknown): Record<string, Seat> {
  const out: Record<string, Seat> = {}
  if (seats && typeof seats === 'object') {
    for (const [k, v] of Object.entries(seats as Record<string, Seat | null>)) if (v) out[k] = v
  }
  return out
}

function normalize(room: Room): Room {
  return { ...room, seats: normalizeSeats(room.seats), sessionJson: room.sessionJson ?? null }
}

const roomRef = (roomId: string) => ref(init().db, `rooms/${roomId}`)

function create(): RoomStore {
  return {
    subscribe(roomId, cb) {
      let active = true
      let off: (() => void) | null = null
      ensureAuth().then(() => {
        if (!active) return
        off = onValue(roomRef(roomId), (snap) => cb(snap.exists() ? normalize(snap.val() as Room) : null), () => cb(null))
      }, () => { if (active) cb(null) })
      return () => {
        active = false
        off?.()
      }
    },

    async create(roomId, room) {
      await ensureAuth()
      const result = await runTransaction(roomRef(roomId), (cur: unknown) => (cur === null ? room : undefined))
      if (!result.committed) throw new Error('Raumcode schon vergeben.')
    },

    async update(roomId, fn) {
      await ensureAuth()
      let thrown: unknown = null
      const result = await runTransaction(roomRef(roomId), (cur: Room | null) => {
        // Firebase ruft zuerst evtl. mit lokalem null auf, danach mit Serverdaten
        if (cur === null) return cur
        try {
          thrown = null
          return fn(normalize(cur))
        } catch (e) {
          thrown = e
          return undefined
        }
      })
      if (thrown !== null) throw thrown
      if (!result.committed || !result.snapshot.exists()) throw new Error('Raum nicht gefunden.')
      return normalize(result.snapshot.val() as Room)
    },
  }
}

export function firebaseStore(): RoomStore {
  if (!instance) instance = create()
  return instance
}
