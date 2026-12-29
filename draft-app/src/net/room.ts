import { createDraft, currentParticipant } from '../draft/engine.ts'
import type { DraftConfig, DraftState } from '../draft/engine.ts'

// Raum-Modell für den Online-Draft – reine Funktionen über einen serialisierbaren Raum.
// Die Draft-Session wird als JSON-String gespeichert, weil die Realtime Database
// leere Arrays/Objekte beim Zurücklesen verliert.

export const ROOM_VERSION = 1
const MAX_UNDO = 30
const ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'
const ID_LENGTH = 10

export interface Seat { name: string; token: string }
// actors[i] = Platzindex, der past[i] -> nächsten Zustand ausgelöst hat
export interface RoomSession { current: DraftState; past: DraftState[]; actors: number[] }
export interface Room {
  v: 1
  createdAt: number
  updatedAt: number
  config: DraftConfig
  seatCount: number
  adminToken: string            // Token des Erstellers (darf immer rückgängig machen und Plätze freigeben)
  seats: Record<string, Seat>   // Schlüssel '0'..'n-1'; kann beim Lesen fehlen → als {} behandeln
  sessionJson: string | null    // JSON.stringify(RoomSession) oder null (Lobby)
}

export function newRoomId(rand: () => number = Math.random): string {
  let id = ''
  for (let i = 0; i < ID_LENGTH; i++) id += ID_ALPHABET[Math.floor(rand() * ID_ALPHABET.length) % ID_ALPHABET.length]
  return id
}

export function newToken(): string {
  return crypto.randomUUID()
}

export function createRoom(opts: { config: DraftConfig; seatCount: number; creatorName: string; creatorToken: string; now: number }): Room {
  const { config, seatCount, creatorToken, now } = opts
  if (!Number.isInteger(seatCount) || seatCount < 2 || seatCount > 10) throw new Error('Es müssen 2 bis 10 Teilnehmer teilnehmen.')
  const name = opts.creatorName.trim()
  if (!name) throw new Error('Bitte einen Namen eingeben.')
  return {
    v: ROOM_VERSION, createdAt: now, updatedAt: now, config: { ...config }, seatCount,
    adminToken: creatorToken, seats: { '0': { name, token: creatorToken } }, sessionJson: null,
  }
}

export function seatsOf(room: Room): Record<string, Seat> {
  return room.seats ?? {}
}

export function seatOfToken(room: Room, token: string): number | null {
  const seats = seatsOf(room)
  for (let i = 0; i < room.seatCount; i++) if (seats[String(i)]?.token === token) return i
  return null
}

export function freeSeats(room: Room): number[] {
  const seats = seatsOf(room)
  const free: number[] = []
  for (let i = 0; i < room.seatCount; i++) if (!seats[String(i)]) free.push(i)
  return free
}

export function claimSeat(room: Room, name: string, token: string, now: number): Room {
  if (seatOfToken(room, token) !== null) return room
  const trimmed = name.trim()
  if (!trimmed) throw new Error('Bitte einen Namen eingeben.')
  const seats = seatsOf(room)
  if (Object.values(seats).some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
    throw new Error(`Der Name „${trimmed}“ ist schon vergeben.`)
  }
  const free = freeSeats(room)
  if (free.length === 0) throw new Error('Alle Plätze sind belegt.')
  const next: Room = { ...room, seats: { ...seats, [String(free[0])]: { name: trimmed, token } }, updatedAt: now }
  return maybeStart(next, now)
}

export function maybeStart(room: Room, now: number): Room {
  if ((room.sessionJson ?? null) !== null || freeSeats(room).length > 0) return room
  const seats = seatsOf(room)
  // Teilnehmer-ID p${i+1} ↔ Platz i
  const names = Array.from({ length: room.seatCount }, (_, i) => seats[String(i)]!.name)
  const session: RoomSession = { current: createDraft(room.config, names), past: [], actors: [] }
  return { ...room, sessionJson: JSON.stringify(session), updatedAt: now }
}

export function readSession(room: Room): RoomSession | null {
  if (!room.sessionJson) return null
  const s = JSON.parse(room.sessionJson) as RoomSession
  return { current: s.current, past: s.past ?? [], actors: s.actors ?? [] }
}

export function seatOfParticipant(id: string): number {
  return Number(id.slice(1)) - 1
}

export function isMyTurn(room: Room, token: string): boolean {
  const session = readSession(room)
  if (!session || session.current.phase === 'finished') return false
  const mine = seatOfToken(room, token)
  return mine !== null && seatOfParticipant(currentParticipant(session.current).id) === mine
}

export function act(room: Room, token: string, fn: (s: DraftState) => DraftState, now: number): Room {
  if (!isMyTurn(room, token)) throw new Error('Du bist gerade nicht am Zug.')
  const session = readSession(room)!
  const mySeat = seatOfToken(room, token)!
  const next: RoomSession = {
    current: fn(session.current),
    past: [...session.past, session.current].slice(-MAX_UNDO),
    actors: [...session.actors, mySeat].slice(-MAX_UNDO),
  }
  return { ...room, sessionJson: JSON.stringify(next), updatedAt: now }
}

export function canUndo(room: Room, token: string): boolean {
  const session = readSession(room)
  if (!session || session.past.length === 0) return false
  return token === room.adminToken || (session.actors.at(-1) ?? null) === seatOfToken(room, token)
}

export function undoRoom(room: Room, token: string, now: number): Room {
  if (!canUndo(room, token)) throw new Error('Rückgängig ist gerade nicht möglich.')
  const session = readSession(room)!
  const next: RoomSession = {
    current: session.past.at(-1)!,
    past: session.past.slice(0, -1),
    actors: session.actors.slice(0, -1),
  }
  return { ...room, sessionJson: JSON.stringify(next), updatedAt: now }
}

// Platz an eine neue Person übergeben: neues Token, Name bleibt.
export function releaseSeat(room: Room, adminToken: string, seat: number, now: number, token: string = newToken()): { room: Room; token: string } {
  if (adminToken !== room.adminToken) throw new Error('Nur der Ersteller darf Plätze freigeben.')
  const seats = seatsOf(room)
  const cur = seats[String(seat)]
  if (!cur) throw new Error('Dieser Platz ist nicht belegt.')
  const next: Room = { ...room, seats: { ...seats, [String(seat)]: { name: cur.name, token } }, updatedAt: now }
  return { room: next, token }
}

export function personalLink(baseUrl: string, roomId: string, token: string): string {
  return `${baseUrl}#raum=${roomId}&platz=${token}`
}

export function roomLink(baseUrl: string, roomId: string): string {
  return `${baseUrl}#raum=${roomId}`
}

export function parseHash(hash: string): { roomId: string; token: string | null } | null {
  const params = new URLSearchParams(hash.replace(/^#/, ''))
  const roomId = params.get('raum')
  if (!roomId || !/^[a-z0-9]{8,}$/.test(roomId)) return null
  const token = params.get('platz')
  return { roomId, token: token || null }
}
