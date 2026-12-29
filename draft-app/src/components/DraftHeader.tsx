import { currentParticipantIndex, totalRounds } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'
import { turnOrder } from '../ui/turnOrder.ts'

interface Props { state: DraftState; editionLabel: string; canUndo: boolean; onUndo: () => void; onlineLabel?: string; onCopyLink?: () => void
  meId?: string | null; onShowTeam?: (participantIndex: number) => void; onShowTeams?: () => void }

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1]![0]! : '')).toUpperCase()
}

export function DraftHeader({ state, editionLabel, canUndo, onUndo, onlineLabel, onCopyLink, meId = null, onShowTeam, onShowTeams }: Props) {
  const n = state.participants.length
  const total = totalRounds(state)
  const { forward, entries } = turnOrder(state)
  const currentP = state.phase === 'finished' ? null : state.participants[currentParticipantIndex(state)]!
  const many = n > 6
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
          {entries.map(({ index, participant: p, status }) => {
            const cls = status === 'active'
              ? 'slot-pulse border-gold bg-gold/20 text-gold shadow-[0_0_20px_#f5c54288]'
              : status === 'done'
                ? 'border-white/10 bg-slate-900 text-white/40'
                : 'border-white/25 bg-slate-800 text-white/70'
            const content = (
              <>
                {status === 'active' && <span aria-hidden>▶</span>}
                {status === 'done' && <span aria-hidden>✓</span>}
                <span className={many ? 'hidden sm:inline' : ''}>{p.name}</span>
                {many && <span className="sm:hidden">{initials(p.name)}</span>}
                {p.id === meId && <span className="rounded bg-neon/20 px-1 text-[10px] uppercase text-neon">Du</span>}
              </>
            )
            const base = `flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-sm font-black transition-all ${cls}`
            return onShowTeam
              ? <button key={p.id} type="button" title={p.name} onClick={() => onShowTeam(index)} className={`${base} hover:brightness-125`}>{content}</button>
              : <div key={p.id} title={p.name} className={base}>{content}</div>
          })}
        </div>
        {onShowTeams && (
          <button type="button" onClick={onShowTeams}
            className="rounded-lg border border-white/25 px-3 py-2 text-sm font-bold hover:bg-white/10">
            Teams
          </button>
        )}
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
      {currentP && (
        <div className="mx-auto max-w-7xl px-4 pb-2 text-center text-sm font-bold">
          {currentP.id === meId
            ? <span className="text-gold">Du bist dran{state.phase === 'formation' ? ' – wähle die Formation' : ''}</span>
            : <span className="text-white/70">{currentP.name} ist dran{state.phase === 'formation' ? ' – wählt die Formation' : ''}</span>}
        </div>
      )}
      <div className="h-1 bg-white/10"><div className="h-full bg-neon shadow-[0_0_10px_#39ff88] transition-all duration-500" style={{ width: `${progress * 100}%` }} /></div>
    </header>
  )
}
