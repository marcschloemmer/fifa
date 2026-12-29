import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import type { Dataset, Player } from '../data/types.ts'
import { imageUrl } from '../data/normalize.ts'
import { BENCH_GROUPS, BENCH_GROUP_LABEL } from '../draft/eligibility.ts'
import type { BenchGroup } from '../draft/eligibility.ts'
import { availableTargets, currentParticipant, jokersLeft, startingXiAverage } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'
import { getFormation } from '../draft/formations.ts'
import { PackReveal } from '../components/PackReveal.tsx'
import { PlayerCard } from '../components/PlayerCard.tsx'
import { Pitch } from '../components/Pitch.tsx'
import type { DraftApi } from '../app/useDraft.ts'

interface Props { state: DraftState; dataset: Dataset; byId: Map<string, Player>; api: DraftApi }

export function TeamScreen({ state, dataset, byId, api }: Props) {
  const canAct = api.canAct ?? true
  const p = currentParticipant(state)
  const formation = getFormation(p.formationId!)
  const targets = availableTargets(state)
  const slotTargets = targets.flatMap((t) => (t.kind === 'slot' ? [t.slotId] : []))
  const benchPhase = targets.some((t) => t.kind === 'bench')
  const picking = state.phase === 'player' && state.target !== null
  const offers = state.offers.map((id) => byId.get(id)).filter((x): x is Player => !!x)
  const benchPlayers = p.bench.map((id) => byId.get(id)).filter((x): x is Player => !!x)
  const groupCount = (g: BenchGroup) => benchPlayers.filter((b) => BENCH_GROUPS[g].includes(b.positions[0]!)).length

  return (
    <LayoutGroup>
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[1fr_340px]">
        <div>
          {!canAct && (
            <div className="mb-4 rounded-xl border border-white/15 bg-slate-900/80 px-4 py-2 text-center font-bold text-white/80">
              Warte auf <span className="text-gold">{p.name}</span> …
            </div>
          )}
          <h2 className="mb-4 text-center text-2xl font-black uppercase tracking-tight">
            <span className="text-gold">{p.name}</span> · {formation.name}
          </h2>
          <Pitch
            formation={formation} lineup={p.lineup} byId={byId} imageTemplate={dataset.imageTemplate} shared
            selectable={canAct && state.phase === 'target' ? slotTargets : []}
            onSelectSlot={(slotId) => {
              const t = targets.find((x) => x.kind === 'slot' && x.slotId === slotId)
              if (t) api.pickTarget(t)
            }}
          />
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-white/50">Ø Startelf</div>
            <div className="text-5xl font-black tabular-nums text-neon drop-shadow-[0_0_16px_#39ff8888]">{startingXiAverage(p, byId) || '–'}</div>
          </div>

          {benchPhase && state.phase === 'target' && (
            <div className="rounded-2xl border border-gold/40 bg-gold/5 p-4">
              <div className="mb-3 text-center text-sm font-black uppercase tracking-widest text-gold">Bankplatz wählen</div>
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(BENCH_GROUPS) as BenchGroup[]).map((g) => (
                  <motion.button key={g} type="button" disabled={!canAct}
                    whileHover={canAct ? { scale: 1.05 } : undefined} whileTap={canAct ? { scale: 0.97 } : undefined}
                    onClick={() => api.pickTarget({ kind: 'bench', group: g })}
                    className="cursor-pointer rounded-xl disabled:cursor-default disabled:opacity-50 border-2 border-gold bg-slate-900 px-3 py-5 text-center font-black uppercase shadow-[0_0_18px_#f5c54233] hover:bg-gold/15">
                    {BENCH_GROUP_LABEL[g]}
                    <div className="mt-1 text-xs font-semibold normal-case text-white/60">{groupCount(g)} auf der Bank</div>
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {(state.config.jokers ?? 0) > 0 && (
            <div className="flex justify-between rounded-2xl border border-white/10 bg-slate-900/70 px-4 py-3 text-xs font-bold uppercase tracking-widest text-white/50">
              <span>Joker</span><span className="tabular-nums">{jokersLeft(state, currentParticipant(state))} / {state.config.jokers}</span>
            </div>
          )}

          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-4">
            <div className="mb-3 flex justify-between text-xs font-bold uppercase tracking-widest text-white/50">
              <span>Bank</span><span className="tabular-nums">{benchPlayers.length} / {state.config.benchSize}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {benchPlayers.length === 0 && <span className="text-sm text-white/40">Noch niemand</span>}
              {benchPlayers.map((b) => (
                <PlayerCard key={b.id} player={b} size="sm" imageUrl={imageUrl(dataset.imageTemplate, b.id)} layoutId={`player-${b.id}`} />
              ))}
            </div>
          </div>
        </aside>
      </div>

      <AnimatePresence>
        {picking && offers.length > 0 && (
          <PackReveal key={state.offers.join(',')} offers={offers} target={state.target!} imageTemplate={dataset.imageTemplate}
            onPick={api.pickPlayer} jokers={jokersLeft(state, currentParticipant(state))} onReroll={api.reroll}
            canPick={canAct} chooserName={p.name} />
        )}
      </AnimatePresence>
    </LayoutGroup>
  )
}
