import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Dataset, DatasetIndexEntry, Player } from '../data/types.ts'
import {
  apply, chooseFormation, chooseTarget, choosePlayer, createDraft, rerollOffers, undo as undoSession,
} from '../draft/engine.ts'
import type { DraftConfig, DraftSession, DraftState } from '../draft/engine.ts'
import type { DraftTarget } from '../draft/eligibility.ts'
import { clearSession, loadSession, saveSession } from '../draft/persistence.ts'
import { loadDataset, loadIndex } from './datasets.ts'

export interface DraftApi {
  index: DatasetIndexEntry[] | null
  loadError: string | null
  dataset: Dataset | null
  datasetLoading: boolean
  playersById: Map<string, Player>
  session: DraftSession | null
  saved: DraftSession | null
  error: string | null
  clearError: () => void
  notify: (msg: string) => void
  selectEdition: (edition: string) => void
  edition: string | null
  start: (config: DraftConfig, names: string[]) => void
  resume: () => void
  discardSaved: () => void
  pickFormation: (id: string) => void
  pickTarget: (t: DraftTarget) => void
  pickPlayer: (id: string) => void
  reroll: () => void
  undo: () => void
  reset: () => void
  datasetFailed: boolean
  retryDataset: () => void
  canAct?: boolean    // fehlt = true (lokaler Modus)
  canUndo?: boolean   // fehlt = session.past.length > 0
}

const EMPTY: Map<string, Player> = new Map()

export interface DatasetState {
  index: DatasetIndexEntry[] | null
  loadError: string | null
  dataset: Dataset | null
  datasetLoading: boolean
  datasetFailed: boolean
  playersById: Map<string, Player>
  edition: string | null
  retryDataset: () => void
  clearFailed: () => void
}

// Lädt index.json und den Datensatz der gewünschten Edition (ohne Wunsch: neueste, falls fallbackToNewest)
export function useDataset(preferred: string | null, fallbackToNewest: boolean, setError: (msg: string) => void): DatasetState {
  const [index, setIndex] = useState<DatasetIndexEntry[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [loaded, setLoaded] = useState<Dataset | null>(null)
  const [failed, setFailed] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    loadIndex().then(setIndex).catch((e: unknown) => setLoadError(e instanceof Error ? e.message : String(e)))
  }, [])

  const effective = preferred ?? (fallbackToNewest ? index?.[0]?.edition ?? null : null)

  useEffect(() => {
    if (!index || !effective) return
    const entry = index.find((e) => e.edition === effective)
    if (!entry) {
      setFailed(effective)
      setError(`Edition „${effective}“ nicht in index.json gefunden`)
      return
    }
    let cancelled = false
    loadDataset(entry.file)
      .then((d) => { if (!cancelled) setLoaded(d) })
      .catch((e: unknown) => {
        if (cancelled) return
        setFailed(effective)
        setError(e instanceof Error ? e.message : String(e))
      })
    return () => { cancelled = true }
  }, [index, effective, reloadKey, setError])

  const dataset = loaded && loaded.edition === effective ? loaded : null
  const datasetLoading = effective !== null && dataset === null && failed !== effective
  const datasetFailed = effective !== null && failed === effective
  const retryDataset = useCallback(() => { setFailed(null); setReloadKey((k) => k + 1) }, [])
  const clearFailed = useCallback(() => setFailed(null), [])
  const playersById = useMemo(() => (dataset ? new Map(dataset.players.map((p) => [p.id, p])) : EMPTY), [dataset])
  return { index, loadError, dataset, datasetLoading, datasetFailed, playersById, edition: effective, retryDataset, clearFailed }
}

export function useDraft(): DraftApi {
  const [wanted, setWanted] = useState<string | null>(null)
  const [session, setSession] = useState<DraftSession | null>(null)
  const sessionRef = useRef<DraftSession | null>(null)
  const [saved, setSaved] = useState<DraftSession | null>(() => loadSession(localStorage))
  const [error, setError] = useState<string | null>(null)

  // Aktive Edition: laufender Draft > Auswahl im Setup > neueste Edition
  const ds = useDataset(session?.current.config.edition ?? wanted, true, setError)
  const { index, loadError, dataset, datasetLoading, datasetFailed, playersById, retryDataset, clearFailed } = ds
  const effective = ds.edition
  const selectEdition = useCallback((e: string) => { clearFailed(); setWanted(e) }, [clearFailed])
  const commit = useCallback((next: DraftSession) => {
    sessionRef.current = next
    setSession(next)
    saveSession(localStorage, next)
  }, [])

  const run = useCallback((fn: (s: DraftState) => DraftState) => {
    const cur = sessionRef.current
    if (!cur) return
    try {
      commit(apply(cur, fn(cur.current)))
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [commit])

  const start = useCallback((config: DraftConfig, names: string[]) => {
    try {
      const s: DraftSession = { current: createDraft(config, names), past: [] }
      commit(s)
      setSaved(null)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [commit])

  const resume = useCallback(() => {
    if (!saved) return
    sessionRef.current = saved
    setSession(saved)
    setSaved(null)
  }, [saved])

  const discardSaved = useCallback(() => { clearSession(localStorage); setSaved(null) }, [])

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
    const cur = sessionRef.current
    if (!cur || cur.past.length === 0) return
    commit(undoSession(cur))
  }, [commit])

  const reset = useCallback(() => { clearSession(localStorage); sessionRef.current = null; setSession(null); setSaved(null) }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.shiftKey) return
      const el = document.activeElement
      if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) return
      e.preventDefault()
      undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [undo])

  return {
    index, loadError, dataset, datasetLoading, playersById, session, saved, error,
    clearError: () => setError(null), notify: setError,
    datasetFailed, retryDataset,
    selectEdition, edition: effective, start, resume, discardSaved, pickFormation, pickTarget, pickPlayer, reroll, undo, reset,
  }
}
