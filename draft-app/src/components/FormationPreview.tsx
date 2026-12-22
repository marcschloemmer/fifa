import { getFormation } from '../draft/formations.ts'

export function FormationPreview({ formationId }: { formationId: string }) {
  const f = getFormation(formationId)
  return (
    <div
      className="relative h-[200px] w-[160px] overflow-hidden rounded-xl border-2 border-white/25"
      style={{ backgroundImage: 'repeating-linear-gradient(0deg,#15803d 0 10%,#166534 10% 20%)' }}
    >
      <div className="absolute inset-x-0 top-1/2 border-t border-white/40" />
      <div className="absolute left-1/2 top-1/2 size-12 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/40" />
      <div className="absolute left-[22%] right-[22%] top-0 h-[15%] border border-t-0 border-white/40" />
      <div className="absolute bottom-0 left-[22%] right-[22%] h-[15%] border border-b-0 border-white/40" />
      {f.slots.map((s) => (
        <div key={s.id} className="absolute grid size-[22px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-slate-950/85 text-[8px] font-bold text-white ring-1 ring-gold/70"
          style={{ left: `${s.x}%`, top: `${s.y}%` }}>
          {s.position}
        </div>
      ))}
    </div>
  )
}
