import { motion, useReducedMotion } from 'motion/react'
import { useContext, useState } from 'react'
import { LogoContext } from '../app/LogoContext.ts'
import type { Player } from '../data/types.ts'
import { FLIP_S, ratingTier, tierClasses } from '../ui/tiers.ts'
import { PlayerImage } from './PlayerImage.tsx'

export type CardSize = 'sm' | 'md' | 'lg'

interface Props {
  player: Player
  size: CardSize
  imageUrl?: string | null
  faceDown?: boolean
  onClick?: () => void
  highlight?: boolean
  layoutId?: string
  // angezeigte Position, z. B. Slot auf dem Spielfeld; Default: Hauptposition
  position?: string
}

const DIMS: Record<CardSize, { w: string; ovr: string; pos: string; name: string; stat: string; meta: string; logo: string }> = {
  sm: { w: 'w-[clamp(54px,15.5vw,76px)]', ovr: 'text-sm sm:text-lg', pos: 'text-[7px] sm:text-[9px]', name: 'text-[8px] sm:text-[10px]', stat: '', meta: '', logo: 'w-2.5 sm:w-3.5' },
  md: { w: 'w-[150px]', ovr: 'text-3xl', pos: 'text-xs', name: 'text-sm', stat: 'text-[10px]', meta: 'text-[9px]', logo: 'w-3.5' },
  lg: { w: 'w-[210px]', ovr: 'text-5xl', pos: 'text-sm', name: 'text-lg', stat: 'text-xs', meta: 'text-[11px]', logo: 'w-5.5' },
}

function statRows(p: Player): [string, number][] {
  if (p.gk) {
    const g = p.gk
    return [['DIV', g.div], ['REF', g.ref], ['HAN', g.han], ['SPD', g.spd], ['KIC', g.kic], ['POS', g.pos]]
  }
  if (p.face) {
    const f = p.face
    return [['PAC', f.pac], ['DRI', f.dri], ['SHO', f.sho], ['DEF', f.def], ['PAS', f.pas], ['PHY', f.phy]]
  }
  return []
}

function Badge({ url, title, className }: { url: string | null; title: string; className: string }) {
  const [failed, setFailed] = useState(false)
  if (!url || failed) return null
  return (
    <img src={url} alt={title} title={title} loading="lazy" crossOrigin="anonymous" referrerPolicy="no-referrer" draggable={false}
      className={`mt-1 object-contain drop-shadow ${className}`} onError={() => setFailed(true)} />
  )
}

function StarStat({ label, title, value }: { label: string; title: string; value: number | null }) {
  if (value === null) return null
  return <span title={`${title}: ${value} von 5`}>{value}★ <span className="opacity-70">{label}</span></span>
}

function CardBack({ visible }: { visible: boolean }) {
  const reduce = useReducedMotion()
  return (
    <motion.div initial={false} animate={{ opacity: visible ? 1 : 0 }} transition={{ duration: 0, delay: reduce ? 0 : FLIP_S / 2 }} className="absolute inset-0 grid place-items-center overflow-hidden rounded-2xl border-2 border-gold bg-slate-900 backface-hidden"
      style={{ transform: 'rotateY(180deg)', backgroundImage: 'repeating-linear-gradient(45deg,#0f172a 0 8px,#1e293b 8px 16px)' }}>
      <div className="grid aspect-square w-1/2 place-items-center rounded-full border-2 border-gold/80 bg-slate-950/80 text-xl font-black tracking-tighter text-gold shadow-[0_0_24px_#f5c54255]">FC</div>
    </motion.div>
  )
}

export function PlayerCard({ player, size, imageUrl = null, faceDown = false, onClick, highlight = false, layoutId, position }: Props) {
  const shownPos = position ?? player.positions[0]
  const offPos = position !== undefined && !player.positions.some((p) => p === position)
  const reduce = useReducedMotion()
  const d = DIMS[size]
  const logos = useContext(LogoContext)
  const clubUrl = logos.club(player.club, player.league)
  const flagUrl = logos.nation(player.nation)
  const tier = ratingTier(player.overall)
  const small = size === 'sm'
  const stats = small ? [] : statRows(player)

  return (
    <motion.div
      layoutId={layoutId}
      className={`${d.w} aspect-[3/4] shrink-0 [perspective:900px] ${onClick ? 'cursor-pointer' : ''}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
    >
      <motion.div
        className="relative h-full w-full [transform-style:preserve-3d]"
        initial={false}
        animate={reduce ? { opacity: 1 } : { rotateY: faceDown ? 180 : 0 }}
        transition={{ duration: reduce ? 0 : FLIP_S, ease: 'easeInOut' }}
        style={reduce && faceDown ? { opacity: 0 } : undefined}
      >
        <motion.div initial={false} animate={{ opacity: faceDown ? 0 : 1 }} transition={{ duration: 0, delay: reduce ? 0 : FLIP_S / 2 }}
          className={`absolute inset-0 flex flex-col overflow-hidden rounded-2xl p-[6%] backface-hidden ${tierClasses(tier)} ${highlight ? 'ring-4 ring-gold shadow-[0_0_32px_#f5c542aa]' : 'shadow-lg shadow-black/50'}`}>
          <div className="relative z-10 flex min-h-0 flex-1">
            <div className="z-10 flex w-[30%] flex-col items-center leading-none">
              <span className={`${d.ovr} font-black tabular-nums`}>{player.overall}</span>
              <span className={`${d.pos} mt-0.5 font-bold uppercase${offPos ? ' text-red-700' : ''}`} title={offPos ? 'Nicht auf Stammposition' : undefined}>{shownPos}</span>
              {/* md: nebeneinander, sonst ragen die Logos in die Namenszeile */}
              <div className={size === 'md' ? 'flex items-center gap-1' : 'contents'}>
                {!small && <Badge url={flagUrl} title={player.nation} className={`${d.logo} rounded-sm`} />}
                <Badge url={clubUrl} title={player.club} className={d.logo} />
              </div>
            </div>
            <div className="absolute inset-y-0 right-0 flex w-[78%] items-end justify-center">
              <PlayerImage src={imageUrl} alt={player.name} className="h-full w-full drop-shadow-[0_4px_6px_rgba(0,0,0,.45)]" />
            </div>
          </div>
          <div className={`relative z-10 mt-1 truncate border-t border-current/30 pt-1 text-center font-black uppercase ${d.name}`}>{player.name}</div>
          {!small && (
            <>
              <div className={`relative z-10 mt-0.5 flex justify-center gap-3 font-bold tabular-nums ${d.stat}`}>
                <StarStat label="SM" title="Skill Moves" value={player.skillMoves} />
                <StarStat label="WF" title="Weak Foot" value={player.weakFoot} />
              </div>
              <div className={`relative z-10 mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 px-1 font-bold tabular-nums ${d.stat}`}>
                {stats.map(([k, v]) => (
                  <div key={k} className="flex justify-between"><span>{v}</span><span className="opacity-70">{k}</span></div>
                ))}
              </div>
              <div className={`relative z-10 mt-1 truncate text-center opacity-80 ${d.meta}`}>{player.club} · {player.league}</div>
            </>
          )}
        </motion.div>
        <CardBack visible={faceDown} />
      </motion.div>
    </motion.div>
  )
}
