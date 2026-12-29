import { useState } from 'react'
import { motion } from 'motion/react'
import { getFormation } from '../draft/formations.ts'
import { currentParticipant } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'
import { FormationPreview } from '../components/FormationPreview.tsx'

interface Props { state: DraftState; onPick: (id: string) => void; canAct?: boolean }

export function FormationScreen({ state, onPick, canAct = true }: Props) {
  const [selected, setSelected] = useState<string | null>(null)
  const sel = canAct && selected && state.formationOffers.includes(selected) ? selected : null
  const name = currentParticipant(state).name
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 text-center">
      <h2 className="text-4xl font-black uppercase tracking-tight">
        <span className="text-gold">{name}</span>, wähle deine Formation
      </h2>
      <div className="mt-10 flex flex-wrap justify-center gap-6 [perspective:1000px]">
        {state.formationOffers.map((id, i) => (
          <motion.button
            key={`${state.turn}-${id}`} type="button" onClick={() => setSelected(id)} disabled={!canAct}
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: i * 0.08 }}
            whileHover={canAct ? { y: -6, rotateX: 4 } : undefined} whileTap={canAct ? { scale: 0.97 } : undefined}
            className={`${canAct ? 'cursor-pointer' : 'cursor-default'} rounded-2xl border-4 bg-slate-900/80 p-4 transition-colors ${sel === id ? 'border-gold shadow-[0_0_32px_#f5c54299]' : 'border-white/10 hover:border-white/30'}`}
          >
            <FormationPreview formationId={id} />
            <div className="mt-3 text-2xl font-black tabular-nums">{getFormation(id).name}</div>
          </motion.button>
        ))}
      </div>
      <button type="button" disabled={!sel} onClick={() => sel && onPick(sel)}
        className="mt-10 rounded-xl bg-gold px-8 py-3 text-lg font-bold text-slate-950 shadow-[0_0_24px_#f5c54266] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100">
        {canAct ? 'Formation bestätigen' : `${name} wählt gerade …`}
      </button>
    </div>
  )
}
