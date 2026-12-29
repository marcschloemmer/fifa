import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { chooseFormation, choosePlayer, chooseTarget, rerollOffers } from '../draft/engine.ts'
import type { DraftSession, DraftState } from '../draft/engine.ts'
import type { DraftTarget } from '../draft/eligibility.ts'
import {
  act, canUndo as roomCanUndo, claimSeat, isMyTurn, newToken, personalLink as makePersonalLink, readSession,
  roomLink, seatOfParticipant, seatOfToken, undoRoom,
} from '../net/room.ts'
import type { Room, RoomSession } from '../net/room.ts'
import type { RoomStore } from '../net/store.ts'
import { useDataset } from './useDraft.ts'
import type { DraftApi } from './useDraft.ts'

export interface OnlineInfo {
  roomId: string
  room: Room | null
  loaded: boolean              // erster Stand vom Server angekommen
  mySeat: number | null
  isAdmin: boolean
  myTurn: boolean
  link: string                 // roomLink
  personalLink: string | null  // nur mit eigenem Token
  join: (name: string) => void
  leave: () => void            // Hash entfernen, zurück zur Startseite (Raum bleibt bestehen)
}

const tokenKey = (roomId: string) => `fc-draft:room:${roomId}`

export function loadRoomToken(roomId: string): string | null {
  try {
    const raw = localStorage.getItem(tokenKey(roomId))
    if (!raw) return null
    const v = JSON.parse(raw) as { token?: unknown }
    return typeof v.token === 'string' ? v.token : null
  } catch {
    return null
  }
}

export function saveRoomToken(roomId: string, token: string): void {
  try { localStorage.setItem(tokenKey(roomId), JSON.stringify({ token })) } catch { /* Speicher voll/gesperrt */ }
}

function baseUrl(): string {
  return location.href.split('#')[0]!
}

const NOOP = () => {}

export function useOnlineDraft(roomId: string, tokenFromLink: string | null, store: RoomStore): DraftApi & { online: OnlineInfo } {
  const [token, setToken] = useState<string | null>(() => {
    if (tokenFromLink) { saveRoomToken(roomId, tokenFromLink); return tokenFromLink }
    return loadRoomToken(roomId)
  })
  const [room, setRoom] = useState<Room | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Token nicht in der Adresszeile stehen lassen
  useEffect(() => {
    if (tokenFromLink) history.replaceState(null, '', `#raum=${roomId}`)
  }, [roomId, tokenFromLink])

  // OnlineApp wird pro Raum neu gemountet → roomId/store ändern sich nicht
  useEffect(() => {
    return store.subscribe(roomId, (r) => { setRoom(r); setLoaded(true) })
  }, [store, roomId])

  const roomSession: RoomSession | null = useMemo(() => {
    if (!room) return null
    try { return readSession(room) } catch { return null }
  }, [room])
  const session: DraftSession | null = useMemo(
    () => (roomSession ? { current: roomSession.current, past: roomSession.past } : null),
    [roomSession],
  )

  const ds = useDataset(room?.config.edition ?? null, false, setError)
  const { dataset } = ds

  const mySeat = room && token ? seatOfToken(room, token) : null
  const myTurn = !!(room && token && isMyTurn(room, token))
  const isAdmin = !!(room && token && room.adminToken === token)
  const canUndo = !!(room && token && roomCanUndo(room, token))

  // Benachrichtigung über fremde Picks (nicht beim ersten Laden)
  const prevSession = useRef<RoomSession | null | undefined>(undefined)
  const mySeatRef = useRef(mySeat)
  const byIdRef = useRef(ds.playersById)
  useEffect(() => {
    mySeatRef.current = mySeat
    byIdRef.current = ds.playersById
  })
  useEffect(() => {
    const prev = prevSession.current
    prevSession.current = roomSession
    if (prev === undefined || !prev || !roomSession) return
    const actor = roomSession.actors.at(-1)
    const before = roomSession.past.at(-1)
    if (actor === undefined || actor === mySeatRef.current || !before || before.phase !== 'player') return
    if (roomSession.current.drafted.length <= prev.current.drafted.length) return
    const playerId = roomSession.current.drafted.at(-1)!
    const chooser = before.participants.find((p) => seatOfParticipant(p.id) === actor)
    const player = byIdRef.current.get(playerId)
    if (!chooser) return
    setError(player ? `${chooser.name} wählt ${player.name} (${player.overall})` : `${chooser.name} hat gewählt`)
  }, [roomSession])

  // Tab-Titel
  useEffect(() => {
    document.title = myTurn ? '● Du bist dran – FC Draft' : 'FC Draft'
    return () => { document.title = 'FC Draft' }
  }, [myTurn])

  const clearError = useCallback(() => setError(null), [])
  const report = useCallback((e: unknown) => setError(e instanceof Error ? e.message : String(e)), [])

  const run = useCallback((fn: (s: DraftState) => DraftState) => {
    if (!token) { setError('Du hast in diesem Draft keinen Platz.'); return }
    store.update(roomId, (r) => act(r, token, fn, Date.now())).catch(report)
  }, [store, roomId, token, report])

  const pickFormation = useCallback((id: string) => run((s) => chooseFormation(s, id)), [run])
  const pickTarget = useCallback((t: DraftTarget) => {
    if (!dataset) { setError('Spielerdaten sind noch nicht geladen.'); return }
    run((s) => chooseTarget(s, t, dataset.players))
  }, [run, dataset])
  const pickPlayer = useCallback((id: string) => run((s) => choosePlayer(s, id)), [run])
  const reroll = useCallback(() => {
    if (!dataset) { setError('Spielerdaten sind noch nicht geladen.'); return }
    run((s) => rerollOffers(s, dataset.players))
  }, [run, dataset])

  const undo = useCallback(() => {
    if (!token) return
    store.update(roomId, (r) => undoRoom(r, token, Date.now())).catch(report)
  }, [store, roomId, token, report])

  const join = useCallback((name: string) => {
    let t = token
    if (!t) {
      t = newToken()
      saveRoomToken(roomId, t)
      setToken(t)
    }
    const mine = t
    store.update(roomId, (r) => claimSeat(r, name, mine, Date.now())).catch(report)
  }, [store, roomId, token, report])

  const leave = useCallback(() => {
    history.replaceState(null, '', location.pathname + location.search)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return
      const el = document.activeElement
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return
      e.preventDefault()
      if (canUndo) undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo, canUndo])

  const online: OnlineInfo = {
    roomId, room, loaded, mySeat, isAdmin, myTurn,
    link: roomLink(baseUrl(), roomId),
    personalLink: token && mySeat !== null ? makePersonalLink(baseUrl(), roomId, token) : null,
    join, leave,
  }

  return {
    index: ds.index, loadError: ds.loadError, dataset, datasetLoading: ds.datasetLoading, playersById: ds.playersById,
    session, saved: null, error,
    clearError, notify: setError,
    selectEdition: NOOP, edition: ds.edition,
    start: NOOP, resume: NOOP, discardSaved: NOOP,
    pickFormation, pickTarget, pickPlayer, reroll, undo, reset: leave,
    datasetFailed: ds.datasetFailed, retryDataset: ds.retryDataset,
    canAct: myTurn, canUndo,
    online,
  }
}
