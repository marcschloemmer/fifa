import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from 'motion/react'
import confetti from 'canvas-confetti'
import type { Player } from '../data/types.ts'
import { LogoContext } from '../app/LogoContext.ts'
import { imageUrl } from '../data/normalize.ts'
import { BENCH_GROUP_LABEL } from '../draft/eligibility.ts'
import type { DraftTarget } from '../draft/eligibility.ts'
import { FAN_SETTLE_MS, FAN_STAGGER_S, FLIP_STAGGER_S, PICK_MS, WALKOUT_MS, isBigWalkout, isWalkout } from '../ui/tiers.ts'
import { displayOrder } from '../ui/order.ts'
import { useNarrow } from '../ui/useNarrow.ts'
import { PlayerCard } from './PlayerCard.tsx'

interface Props {
  offers: Player[]            // nach Overall absteigend (Engine-Reihenfolge)
  target: DraftTarget
  imageTemplate: string | null
  onPick: (id: string) => void
  jokers: number              // übrige Joker des Spielers am Zug
  onReroll: () => void
  canPick?: boolean           // false: nur zuschauen (Online, jemand anderes ist dran)
  chooserName?: string
}

const GOLD_COLORS = ['#f5c542', '#fde68a', '#ffffff']

function cannons() {
  confetti({ particleCount: 120, angle: 60, spread: 70, startVelocity: 65, origin: { x: 0, y: 0.75 }, colors: GOLD_COLORS })
  confetti({ particleCount: 120, angle: 120, spread: 70, startVelocity: 65, origin: { x: 1, y: 0.75 }, colors: GOLD_COLORS })
}

function celebrate(big: boolean) {
  if (!big) {
    confetti({ particleCount: 140, spread: 90, origin: { y: 0.55 }, colors: GOLD_COLORS })
    return
  }
  // ab 90: Seitenkanonen + Sternen-Burst in der Mitte
  cannons()
  confetti({ particleCount: 60, spread: 360, startVelocity: 35, scalar: 1.4, shapes: ['star'], origin: { y: 0.45 }, colors: ['#f5c542', '#fff7cc'] })
}

function targetLabel(t: DraftTarget): string {
  return t.kind === 'slot' ? `Position ${t.position}` : `Bank · ${BENCH_GROUP_LABEL[t.group]}`
}

export function PackReveal({ offers, target, imageTemplate, onPick, jokers, onReroll, canPick = true, chooserName = '' }: Props) {
  const reduce = !!useReducedMotion()
  const size = useNarrow() ? 'md' : 'lg'
  const best = offers.reduce((a, b) => (b.overall > a.overall ? b : a), offers[0]!)
  const big = isBigWalkout(best.overall)
  const isPresent = useIsPresent()
  const presentRef = useRef(true)
  type WalkStep = { img: string | null; text: string; round?: boolean }
  const logos = useContext(LogoContext)
  const walkSteps = useMemo<WalkStep[]>(() => {
    if (reduce || !isWalkout(best.overall)) return []
    const flag: WalkStep = { img: logos.nation(best.nation), text: best.nation, round: true }
    const club: WalkStep = { img: logos.club(best.club, best.league), text: best.club }
    const pos: WalkStep = { img: null, text: best.positions[0]! }
    return [flag, pos, club]
  }, [reduce, best, logos])
  const [walkImgFailed, setWalkImgFailed] = useState<Set<number>>(new Set())

  useEffect(() => {
    walkSteps.forEach((s) => { if (s.img) new Image().src = s.img })
  }, [walkSteps])

  const display = useMemo(() => displayOrder(offers), [offers])

  // flipOrder: aufsteigend nach Overall, die beste Karte zuletzt
  const flipRank = useMemo(() => {
    const asc = [...offers].sort((a, b) => a.overall - b.overall)
    return new Map(asc.map((p, i) => [p.id, i]))
  }, [offers])

  const [walkStep, setWalkStep] = useState(-1)
  const [flash, setFlash] = useState(false)
  const [revealed, setRevealed] = useState(reduce ? offers.length : 0)
  const [chosen, setChosen] = useState<string | null>(null)
  const [rerolling, setRerolling] = useState(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  const iv = useRef<ReturnType<typeof setInterval> | undefined>(undefined)
  const allRevealed = revealed >= offers.length

  const clearAll = () => { timers.current.forEach(clearTimeout); timers.current = []; clearInterval(iv.current) }

  useEffect(() => {
    if (reduce) return
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms))
    const startFlips = () => {
      iv.current = setInterval(() => setRevealed((r) => {
        if (r + 1 >= offers.length) clearInterval(iv.current)
        return r + 1
      }), FLIP_STAGGER_S * 1000)
    }
    let t = offers.length * FAN_STAGGER_S * 1000 + FAN_SETTLE_MS
    if (walkSteps.length > 0) {
      const per = WALKOUT_MS / walkSteps.length
      walkSteps.forEach((_, i) => at(t + i * per, () => setWalkStep(i)))
      t += WALKOUT_MS
      at(t, () => {
        setWalkStep(-1)
        setFlash(true)
        celebrate(big)
      })
      if (big) at(t + 350, cannons)
      at(t + 450, () => setFlash(false))
      t += 500
    }
    at(t, startFlips)
    return clearAll
    // einmalig beim Mounten (die Komponente wird pro Angebot neu gemountet)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const skip = useCallback(() => {
    clearAll()
    setWalkStep(-1)
    setFlash(false)
    setRevealed(offers.length)
  }, [offers.length])

  const pick = useCallback((id: string) => {
    if (!canPick || chosen || !flipRank.has(id) || flipRank.get(id)! >= revealed) return
    setChosen(id)
    timers.current.push(setTimeout(() => { if (presentRef.current) onPick(id) }, reduce ? 0 : PICK_MS))
  }, [canPick, chosen, flipRank, revealed, reduce, onPick])

  const canReroll = canPick && allRevealed && !chosen && !rerolling && jokers > 0
  const reroll = useCallback(() => {
    if (!canReroll) return
    setRerolling(true)
    onReroll()
  }, [canReroll, onReroll])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'j' || e.key === 'J') { reroll(); return }
      if (e.key === ' ') { e.preventDefault(); if (!allRevealed) skip(); return }
      if (!canPick) return
      const n = Number(e.key)
      if (n >= 1 && n <= offers.length) pick(display[n - 1]!.id)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [allRevealed, skip, pick, reroll, offers.length, display, canPick])

  useEffect(() => () => clearAll(), [])

  useEffect(() => {
    presentRef.current = isPresent
    if (!isPresent) clearAll()
  }, [isPresent])

  const spread = (i: number) => (i - (offers.length - 1) / 2) * 7

  return (
    <motion.div className="fixed inset-0 z-40 overflow-y-auto overscroll-contain" exit={{ transition: { duration: 0.3 } }}>
      <motion.div className="fixed inset-0 bg-slate-950/85 backdrop-blur-md"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.3 } }}
        onClick={() => { if (!allRevealed) skip() }} />

      <div className="relative z-10 flex min-h-full flex-col items-center justify-center px-3 py-6 sm:py-10">
        <motion.div className="mb-6 text-center" initial={{ opacity: 0, y: -10 }} animate={{ opacity: chosen ? 0 : 1, y: 0 }}>
          <div className="text-sm font-bold uppercase tracking-[0.2em] sm:tracking-[0.35em] text-white/60">{canPick ? 'Wähle deinen Spieler' : `${chooserName} wählt …`}</div>
          <div className="text-3xl font-black uppercase tracking-tight text-gold sm:text-4xl">{targetLabel(target)}</div>
        </motion.div>

        <div className="flex flex-wrap items-end justify-center gap-3 sm:gap-4">
          {display.map((p, i) => {
            const isChosen = chosen === p.id
            const other = chosen !== null && !isChosen
            const faceDown = (flipRank.get(p.id) ?? 0) >= revealed
            return (
              <motion.div key={p.id} className="flex flex-col items-center gap-2"
                initial={reduce ? { opacity: 0 } : { y: 320, opacity: 0, rotate: spread(i) }}
                animate={other ? { y: 200, opacity: 0 } : { y: 0, opacity: walkStep >= 0 ? 0.35 : 1, rotate: 0, scale: isChosen ? 1.1 : 1 }}
                transition={other ? { duration: 0.4 } : { delay: chosen ? 0 : i * FAN_STAGGER_S, type: 'spring', stiffness: 160, damping: 18 }}
                whileHover={canPick && !faceDown && !chosen && !reduce ? { y: -14 } : undefined}
              >
                <PlayerCard
                  player={p} size={size} faceDown={faceDown} imageUrl={imageUrl(imageTemplate, p.id)}
                  layoutId={`player-${p.id}`} onClick={canPick ? () => pick(p.id) : undefined}
                  highlight={isWalkout(best.overall) && allRevealed && !chosen && p.id === best.id}
                />
                <span className={`hidden size-7 place-items-center rounded-md border border-white/25 text-sm font-bold text-white/70 transition-opacity sm:grid ${faceDown || chosen || !canPick ? 'opacity-0' : ''}`}>{i + 1}</span>
              </motion.div>
            )
          })}
        </div>

        <div className="mt-6 h-12">
          {!allRevealed && (
            <button type="button" onClick={skip} className="rounded-xl border border-white/30 px-6 py-2 font-bold text-white/80 transition hover:bg-white/10">
              Überspringen <span className="hidden text-xs text-white/50 sm:inline">(Leertaste)</span>
            </button>
          )}
          {canReroll && (
            <button type="button" onClick={reroll} className="rounded-xl border-2 border-gold px-6 py-2 font-black uppercase text-gold transition hover:bg-gold/15">
              🃏 Joker: neu ziehen ({jokers})
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {walkStep >= 0 && (
          <motion.div key={walkStep} className="pointer-events-none fixed inset-0 z-20 grid place-items-center"
            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.15 }} transition={{ duration: 0.3 }}>
            {walkSteps[walkStep]!.img && !walkImgFailed.has(walkStep) ? (
              <img src={walkSteps[walkStep]!.img!} alt={walkSteps[walkStep]!.text} referrerPolicy="no-referrer" draggable={false}
                onError={() => setWalkImgFailed((prev) => new Set(prev).add(walkStep))}
                className={`h-44 w-auto object-contain drop-shadow-[0_0_40px_#f5c542] sm:h-56 ${walkSteps[walkStep]!.round ? 'rounded-xl' : ''}`} />
            ) : (
              <div className={`text-center text-7xl font-black uppercase tracking-tight sm:text-8xl text-gold drop-shadow-[0_0_30px_#f5c542]`}>
                {walkSteps[walkStep]!.text}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
      <AnimatePresence>
        {flash && (
          <motion.div className="pointer-events-none fixed inset-0 z-30 bg-white"
            initial={{ opacity: 0 }} animate={{ opacity: [0, 0.8, 0] }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }} />
        )}
      </AnimatePresence>
    </motion.div>
  )
}
