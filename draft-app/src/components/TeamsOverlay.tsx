import { motion } from 'motion/react'
import { useEffect } from 'react'
import type { Dataset, Player } from '../data/types.ts'
import type { DraftState } from '../draft/engine.ts'
import { TeamOverview } from './TeamOverview.tsx'

interface Props {
  state: DraftState
  dataset: Dataset
  byId: Map<string, Player>
  tab: number
  onTab: (i: number) => void
  onClose: () => void
  meId?: string | null
}

export function TeamsOverlay({ state, dataset, byId, tab, onTab, onClose, meId }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 overflow-y-auto overflow-x-hidden bg-slate-950/95 backdrop-blur" role="dialog" aria-label="Teams">
      <div className="mx-auto max-w-7xl px-4 py-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-2xl font-black uppercase tracking-tight text-gold">Teams</h2>
          <button type="button" onClick={onClose} aria-label="Schließen"
            className="rounded-lg border border-white/25 px-3 py-2 text-sm font-bold hover:bg-white/10">✕</button>
        </div>
        <TeamOverview state={state} dataset={dataset} byId={byId} tab={tab} onTab={onTab} meId={meId} showJokers />
      </div>
    </motion.div>
  )
}
