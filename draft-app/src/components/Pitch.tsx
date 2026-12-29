import type { Formation } from '../draft/formations.ts'
import type { Player } from '../data/types.ts'
import { imageUrl } from '../data/normalize.ts'
import { PlayerCard } from './PlayerCard.tsx'

interface Props {
  formation: Formation
  lineup: Record<string, string>
  byId: Map<string, Player>
  imageTemplate: string | null
  selectable?: string[]
  onSelectSlot?: (slotId: string) => void
  glowPlayerId?: string
  shared?: boolean   // layoutId für Flug-Animation aus dem PackReveal
}

export function Pitch({ formation, lineup, byId, imageTemplate, selectable = [], onSelectSlot, glowPlayerId, shared = false }: Props) {
  const line = 'absolute border-white/40'
  return (
    <div
      className="relative mx-auto aspect-[4/5] overflow-hidden rounded-3xl border-4 border-white/20 shadow-2xl"
      style={{
        width: 'min(100%, calc(min(74vh, 760px) * 0.8))',
        backgroundImage: 'repeating-linear-gradient(0deg,#15803d 0 10%,#166534 10% 20%)',
      }}
    >
      <div className={`${line} inset-x-0 top-1/2 border-t-2`} />
      <div className={`${line} left-1/2 top-1/2 aspect-square w-1/4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2`} />
      <div className={`${line} left-[22%] right-[22%] top-0 h-[15%] border-2 border-t-0`} />
      <div className={`${line} bottom-0 left-[22%] right-[22%] h-[15%] border-2 border-b-0`} />
      <div className={`${line} left-[36%] right-[36%] top-0 h-[6%] border-2 border-t-0`} />
      <div className={`${line} bottom-0 left-[36%] right-[36%] h-[6%] border-2 border-b-0`} />
      {formation.slots.map((s) => {
        const pid = lineup[s.id]
        const player = pid ? byId.get(pid) : undefined
        const can = selectable.includes(s.id)
        return (
          <div key={s.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
            {player ? (
              <PlayerCard
                player={player} size="sm" highlight={glowPlayerId === player.id}
                imageUrl={imageUrl(imageTemplate, player.id)}
                layoutId={shared ? `player-${player.id}` : undefined}
                position={s.position}
              />
            ) : can ? (
              <button
                type="button" onClick={() => onSelectSlot?.(s.id)} aria-label={`Position ${s.position} wählen`}
                className="slot-pulse grid size-12 cursor-pointer place-items-center rounded-full border-2 border-neon bg-neon/15 text-neon transition hover:scale-110 hover:bg-neon/30 sm:size-16"
              >
                <span className="text-lg font-black leading-none sm:text-xl">+</span>
                <span className="text-[10px] font-bold leading-none">{s.position}</span>
              </button>
            ) : (
              <div className="grid size-11 place-items-center rounded-full border-2 border-white/20 bg-slate-800/60 text-[10px] font-bold text-white/50 sm:size-14">
                {s.position}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
