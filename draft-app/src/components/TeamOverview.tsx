import { motion } from 'motion/react'
import type { Dataset, Player } from '../data/types.ts'
import { imageUrl } from '../data/normalize.ts'
import { currentParticipantIndex, jokersLeft, startingXiAverage } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'
import { getFormation } from '../draft/formations.ts'
import { Pitch } from './Pitch.tsx'
import { PlayerCard } from './PlayerCard.tsx'

interface Props {
  state: DraftState
  dataset: Dataset
  byId: Map<string, Player>
  tab: number
  onTab: (i: number) => void
  meId?: string | null
  showJokers?: boolean
}

export function TeamOverview({ state, dataset, byId, tab, onTab, meId = null, showJokers = false }: Props) {
  const team = state.participants[tab] ?? state.participants[0]!
  const current = state.phase === 'finished' ? -1 : currentParticipantIndex(state)
  const formation = team.formationId ? getFormation(team.formationId) : null
  const lineupPlayers = Object.values(team.lineup).map((id) => byId.get(id)).filter((x): x is Player => !!x)
  const topPlayer = lineupPlayers.reduce<Player | undefined>((a, b) => (!a || b.overall > a.overall ? b : a), undefined)
  const benchPlayers = team.bench.map((id) => byId.get(id)).filter((x): x is Player => !!x)
  const jokers = state.config.jokers ?? 0

  return (
    <div>
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {state.participants.map((p, i) => (
          <button key={p.id} type="button" onClick={() => onTab(i)}
            className={`rounded-lg px-4 py-2 font-bold transition ${p.id === team.id ? 'bg-gold text-slate-950' : 'bg-slate-900 text-white/70 hover:text-white'}`}>
            {i === current && <span className="mr-1 text-xs">▶</span>}
            {p.name}{p.id === meId ? ' (Du)' : ''}
          </button>
        ))}
      </div>

      <motion.div key={team.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        {formation
          ? <Pitch formation={formation} lineup={team.lineup} byId={byId} imageTemplate={dataset.imageTemplate} glowPlayerId={topPlayer?.id} />
          : <div className="grid min-h-48 place-items-center rounded-2xl border border-white/10 bg-slate-900/70 p-6 text-white/60">Noch keine Formation gewählt</div>}
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-white/50">{formation ? `${formation.name} · ` : ''}Ø Startelf</div>
            <div className="text-5xl font-black tabular-nums text-neon">{startingXiAverage(team, byId)}</div>
            {showJokers && jokers > 0 && (
              <div className="mt-2 text-sm font-bold text-gold">Joker {jokersLeft(state, team)} / {jokers}</div>
            )}
          </div>
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
            <div className="mb-3 text-xs font-bold uppercase tracking-widest text-white/50">Bank</div>
            <div className="flex flex-wrap gap-2">
              {benchPlayers.length === 0 && <span className="text-sm text-white/40">Keine Bank</span>}
              {benchPlayers.map((b) => <PlayerCard key={b.id} player={b} size="sm" imageUrl={imageUrl(dataset.imageTemplate, b.id)} />)}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
