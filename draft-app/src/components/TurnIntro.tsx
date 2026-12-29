import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { currentParticipant, totalRounds } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'

const AUTO_CLOSE_MS = 1200
const AGAIN_CLOSE_MS = 900

interface Props {
  state: DraftState | null
  pastLength: number
  mySeatParticipantId?: string | null  // Online: eigener Teilnehmer → „Du bist dran!“
  suppressInitial?: boolean            // Online: beim ersten Laden keine Einblendung
}

export function TurnIntro({ state, pastLength, mySeatParticipantId = null, suppressInitial = false }: Props) {
  const reduce = useReducedMotion()
  const key = state && state.phase !== 'finished' ? `${state.phase === 'formation' ? 0 : state.round}:${state.turn}` : null
  const [prev, setPrev] = useState<{ key: string | null; pastLength: number; pid: string | null; seen: boolean }>({ key: null, pastLength: 0, pid: null, seen: false })
  const [show, setShow] = useState<{ again: boolean } | null>(null)

  // Zustand während des Renderns anpassen (kein Effekt nötig)
  if (key !== prev.key) {
    const pid = state && key ? currentParticipant(state).id : null
    setPrev({ key, pastLength, pid, seen: prev.seen || key !== null })
    const initial = !prev.seen && suppressInitial
    if (key && !initial && pastLength >= prev.pastLength) setShow({ again: pid === prev.pid })
    if (!key) setShow(null)
  } else if (pastLength !== prev.pastLength) {
    setPrev({ ...prev, pastLength })
  }

  useEffect(() => {
    if (!show) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setShow(null) }
    }
    window.addEventListener('keydown', onKey)
    const t = setTimeout(() => setShow(null), reduce ? 800 : (show.again ? AGAIN_CLOSE_MS : AUTO_CLOSE_MS))
    return () => { window.removeEventListener('keydown', onKey); clearTimeout(t) }
  }, [show, reduce])

  return (
    <AnimatePresence>
      {show && state && (
        <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={() => setShow(null)} role="dialog" aria-label="Am Zug"
          className="fixed inset-0 z-[60] grid cursor-pointer place-items-center overflow-hidden bg-slate-950/90 backdrop-blur-sm">
          {!reduce && (
            <motion.div initial={{ x: '-100%' }} animate={{ x: '100%' }} transition={{ duration: 0.6, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-gold/40 to-transparent" />
          )}
          <div className="text-center">
            <div className="mb-3 text-lg font-bold uppercase tracking-[0.4em] text-white/60">{mySeatParticipantId !== null && currentParticipant(state).id === mySeatParticipantId ? 'Du bist dran!' : show.again ? 'Nochmal du!' : 'Am Zug'}</div>
            <motion.div
              initial={reduce ? { opacity: 0 } : { scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
              transition={reduce ? { duration: 0.2 } : { type: 'spring', stiffness: 260, damping: 16 }}
              className="break-words px-4 text-5xl font-black uppercase tracking-tight text-gold drop-shadow-[0_0_30px_#f5c542aa] sm:text-8xl">
              {currentParticipant(state).name}
            </motion.div>
            <div className="mt-4 text-xl font-semibold tabular-nums text-white/80">
              {state.phase === 'formation' ? 'Formationswahl' : `Runde ${state.round} von ${totalRounds(state)}`}
            </div>
            {!reduce && (
              <motion.div className="mx-auto mt-10 h-1 w-40 origin-left rounded bg-gold/60" initial={{ scaleX: 1 }} animate={{ scaleX: 0 }}
                transition={{ duration: (show.again ? AGAIN_CLOSE_MS : AUTO_CLOSE_MS) / 1000, ease: 'linear' }} />
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
