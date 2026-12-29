import { describe, expect, it } from 'vitest'
import { availableTargets, chooseFormation, choosePlayer, chooseTarget, currentParticipant } from '../draft/engine.ts'
import type { DraftConfig, DraftState } from '../draft/engine.ts'
import { makePlayers } from '../draft/testPlayers.ts'
import {
  act, canUndo, claimSeat, createRoom, freeSeats, isMyTurn, newRoomId, parseHash, personalLink, readSession,
  releaseSeat, roomLink, seatOfParticipant, seatOfToken, undoRoom,
} from './room.ts'
import type { Room } from './room.ts'

const config: DraftConfig = { edition: 'fc27', minOverall: 80, includeWomen: false, benchSize: 7, seed: 42, jokers: 1 }
const players = makePlayers()

function room(seatCount = 4, cfg = config): Room {
  return createRoom({ config: cfg, seatCount, creatorName: 'Anna', creatorToken: 't0', now: 1 })
}

function fullRoom(seatCount = 4, cfg = config): Room {
  let r = room(seatCount, cfg)
  const names = ['Ben', 'Cem', 'Dana', 'Eli', 'Fay', 'Gus', 'Hal', 'Ida', 'Jo']
  for (let i = 1; i < seatCount; i++) r = claimSeat(r, names[i - 1]!, `t${i}`, 2)
  return r
}

function tokenOnTurn(r: Room): string {
  const s = readSession(r)!
  return r.seats[String(seatOfParticipant(currentParticipant(s.current).id))]!.token
}

function step(s: DraftState): DraftState {
  if (s.phase === 'formation') return chooseFormation(s, s.formationOffers[0]!)
  if (s.phase === 'target') return chooseTarget(s, availableTargets(s)[0]!, players)
  return choosePlayer(s, s.offers[0]!)
}

describe('createRoom', () => {
  it('belegt Platz 0, Session null', () => {
    const r = room()
    expect(r.seats['0']).toEqual({ name: 'Anna', token: 't0' })
    expect(r.adminToken).toBe('t0')
    expect(r.sessionJson).toBeNull()
    expect(freeSeats(r)).toEqual([1, 2, 3])
  })
  it('seatCount 1 oder 11 wirft', () => {
    expect(() => room(1)).toThrow()
    expect(() => room(11)).toThrow()
  })
})

describe('claimSeat', () => {
  it('belegt den nächsten freien Platz', () => {
    const r = claimSeat(room(), '  Ben ', 'tb', 2)
    expect(r.seats['1']).toEqual({ name: 'Ben', token: 'tb' })
    expect(seatOfToken(r, 'tb')).toBe(1)
  })
  it('gleiches Token zweimal → unverändert', () => {
    const r = claimSeat(room(), 'Ben', 'tb', 2)
    expect(claimSeat(r, 'Benno', 'tb', 3)).toBe(r)
  })
  it('doppelter Name (Groß/klein egal) und leerer Name werfen', () => {
    expect(() => claimSeat(room(), 'anna', 'tx', 2)).toThrow(/vergeben/)
    expect(() => claimSeat(room(), '   ', 'tx', 2)).toThrow('Bitte einen Namen eingeben.')
  })
  it('voll → Fehler', () => {
    expect(() => claimSeat(fullRoom(2), 'Zoe', 'tz', 3)).toThrow('Alle Plätze sind belegt.')
  })
})

describe('Start und Serialisierung', () => {
  it('letzter claimSeat startet die Session mit den Platznamen', () => {
    const before = claimSeat(claimSeat(room(), 'Ben', 't1', 2), 'Cem', 't2', 2)
    expect(readSession(before)).toBeNull()
    const r = claimSeat(before, 'Dana', 't3', 3)
    const s = readSession(r)!
    expect(s).not.toBeNull()
    expect(s.past).toEqual([])
    expect(s.actors).toEqual([])
    expect(s.current.participants.map((p) => p.name).sort()).toEqual(['Anna', 'Ben', 'Cem', 'Dana'])
    for (const p of s.current.participants) expect(r.seats[String(seatOfParticipant(p.id))]!.name).toBe(p.name)
  })
  it('JSON-Rundreise liefert identischen Zustand', () => {
    const r = fullRoom()
    const back = JSON.parse(JSON.stringify(r)) as Room
    expect(readSession(back)).toEqual(readSession(r))
  })
})

describe('Züge', () => {
  it('isMyTurn stimmt mit currentParticipant überein, Nicht-Dran wirft', () => {
    const r = fullRoom()
    const on = tokenOnTurn(r)
    const tokens = ['t0', 't1', 't2', 't3']
    for (const t of tokens) expect(isMyTurn(r, t)).toBe(t === on)
    const other = tokens.find((t) => t !== on)!
    expect(() => act(r, other, step, 5)).toThrow('Du bist gerade nicht am Zug.')
    expect(isMyTurn(r, 'unbekannt')).toBe(false)
  })
  it('act mit chooseFormation speichert past/actors', () => {
    const r = fullRoom()
    const on = tokenOnTurn(r)
    const before = readSession(r)!
    const next = act(r, on, (s) => chooseFormation(s, s.formationOffers[0]!), 9)
    const s = readSession(next)!
    expect(s.past).toEqual([before.current])
    expect(s.actors).toEqual([seatOfToken(r, on)])
    expect(s.current.participants.some((p) => p.formationId === before.current.formationOffers[0])).toBe(true)
    expect(next.updatedAt).toBe(9)
  })
  it('canUndo/undoRoom: Akteur darf, anderer nicht, Admin immer', () => {
    let r = fullRoom()
    // sicherstellen, dass der erste Akteur nicht der Admin ist
    while (tokenOnTurn(r) === 't0') r = act(r, 't0', step, 3)
    const actor = tokenOnTurn(r)
    r = act(r, actor, step, 4)
    const lenBefore = readSession(r)!.actors.length
    const bystander = ['t1', 't2', 't3'].find((t) => t !== actor)!
    expect(canUndo(r, actor)).toBe(true)
    expect(canUndo(r, 't0')).toBe(true)
    expect(canUndo(r, bystander)).toBe(false)
    expect(() => undoRoom(r, bystander, 5)).toThrow('Rückgängig ist gerade nicht möglich.')
    const u1 = undoRoom(r, actor, 5)
    expect(readSession(u1)!.actors.length).toBe(lenBefore - 1)
    const u2 = undoRoom(r, 't0', 5)
    expect(readSession(u2)).toEqual(readSession(u1))
  })
  it('vollständige Simulation mit 4 Plätzen und Bank 2 bis finished', () => {
    let r = fullRoom(4, { ...config, benchSize: 2 })
    let guard = 0
    while (readSession(r)!.current.phase !== 'finished') {
      r = act(r, tokenOnTurn(r), step, 10 + guard)
      // Rundreise wie über Firebase
      r = JSON.parse(JSON.stringify(r)) as Room
      if (++guard > 1000) throw new Error('Endlosschleife')
    }
    const s = readSession(r)!
    expect(s.current.drafted.length).toBe(4 * 13)
    expect(s.past.length).toBe(30)
    for (const t of ['t0', 't1', 't2', 't3']) expect(isMyTurn(r, t)).toBe(false)
  })
})

describe('Links und IDs', () => {
  it('parseHash versteht beide Formen, Müll → null', () => {
    expect(parseHash('#raum=abcdefgh23')).toEqual({ roomId: 'abcdefgh23', token: null })
    expect(parseHash('#raum=abcdefgh23&platz=tok-1')).toEqual({ roomId: 'abcdefgh23', token: 'tok-1' })
    expect(parseHash('')).toBeNull()
    expect(parseHash('#foo=bar')).toBeNull()
    expect(parseHash('#raum=')).toBeNull()
    expect(parseHash('#raum=kurz')).toBeNull()
  })
  it('Links lassen sich zurücklesen', () => {
    const link = personalLink('https://x.y/app/', 'abcdefgh23', 'tok')
    expect(parseHash(link.slice(link.indexOf('#')))).toEqual({ roomId: 'abcdefgh23', token: 'tok' })
    expect(roomLink('https://x.y/app/', 'abcdefgh23')).toBe('https://x.y/app/#raum=abcdefgh23')
  })
  it('newRoomId liefert 10 Zeichen aus dem Alphabet', () => {
    for (let i = 0; i < 50; i++) expect(newRoomId()).toMatch(/^[23456789abcdefghjkmnpqrstuvwxyz]{10}$/)
    expect(newRoomId(() => 0.999999)).toBe('zzzzzzzzzz')
  })
})

describe('releaseSeat', () => {
  it('nur Admin; altes Token verliert den Platz, neues hat ihn', () => {
    const r = fullRoom()
    expect(() => releaseSeat(r, 't1', 2, 5)).toThrow()
    const { room: next, token } = releaseSeat(r, 't0', 2, 5)
    expect(seatOfToken(next, 't2')).toBeNull()
    expect(seatOfToken(next, token)).toBe(2)
    expect(next.seats['2']!.name).toBe(r.seats['2']!.name)
  })
})
