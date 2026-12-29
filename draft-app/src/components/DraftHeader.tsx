import { currentParticipantIndex, totalRounds } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'

interface Props { state: DraftState; editionLabel: string; canUndo: boolean; onUndo: () => void; onlineLabel?: string; onCopyLink?: () => void }

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1]![0]! : '')).toUpperCase()
}

export function DraftHeader({ state, editionLabel, canUndo, onUndo, onlineLabel, onCopyLink }: Props) {
  const n = state.participants.length
  const total = totalRounds(state)
  const forward = state.phase === 'formation' || state.round % 2 === 1
  const order = state.participants.map((_, i) => i)
  if (!forward) order.reverse()
  const current = currentParticipantIndex(state)
  const progress = state.phase === 'formation' ? 0 : ((state.round - 1) * n + state.turn) / (total * n)

  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/80 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <div className="min-w-40">
          <div className="text-[11px] font-bold uppercase tracking-widest text-white/50">{editionLabel}</div>
          {onlineLabel && <div className="text-[11px] font-bold uppercase tracking-widest text-neon">{onlineLabel}</div>}
          <div className="text-xl font-black uppercase tracking-tight tabular-nums">
            {state.phase === 'formation' ? 'Formationswahl' : `Runde ${Math.min(state.round, total)} / ${total}`}
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center gap-2" aria-label="Draft-Reihenfolge">
          <span className="text-lg font-black text-neon" title={forward ? 'Reihenfolge vorwärts' : 'Reihenfolge rückwärts'}>{forward ? '→' : '←'}</span>
          {order.map((i) => {
            const p = state.participants[i]!
            const active = i === current && state.phase !== 'finished'
            return (
              <div key={p.id} title={p.name}
                className={`grid place-items-center rounded-full font-black transition-all ${active
                  ? 'size-12 border-4 border-gold bg-gold/20 text-gold shadow-[0_0_20px_#f5c54288]'
                  : 'size-9 border-2 border-white/20 bg-slate-800 text-sm text-white/60'}`}>
                {initials(p.name)}
              </div>
            )
          })}
        </div>
        {onCopyLink && (
          <button type="button" onClick={onCopyLink}
            className="rounded-lg border border-white/30 px-3 py-2 text-sm font-bold text-white/80 transition hover:bg-white/10">
            🔗 Link
          </button>
        )}
        <button type="button" onClick={onUndo} disabled={!canUndo}
          className="rounded-lg border border-alert/60 px-3 py-2 text-sm font-bold text-alert transition hover:bg-alert/15 disabled:cursor-not-allowed disabled:opacity-30">
          ↶ Rückgängig
        </button>
      </div>
      <div className="h-1 bg-white/10"><div className="h-full bg-neon shadow-[0_0_10px_#39ff88] transition-all duration-500" style={{ width: `${progress * 100}%` }} /></div>
    </header>
  )
}
