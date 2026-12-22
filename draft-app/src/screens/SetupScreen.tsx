import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import type { DraftApi } from '../app/useDraft.ts'
import { createDraft, totalRounds } from '../draft/engine.ts'
import type { DraftConfig } from '../draft/engine.ts'
import { poolStats } from '../ui/pool.ts'

const MAX_NAMES = 10
const BTN = 'rounded-xl bg-gold px-6 py-3 font-bold text-slate-950 shadow-[0_0_24px_#f5c54266] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100'

function shuffled<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!] }
  return r
}

interface DrawItem { id: string; name: string }

function Draw({ final, onDone }: { final: DrawItem[]; onDone: () => void }) {
  const reduce = !!useReducedMotion()
  const [order, setOrder] = useState<DrawItem[]>(() => (reduce ? final : shuffled(final)))
  const [settled, setSettled] = useState(reduce)
  const done = useRef(onDone)
  useEffect(() => { done.current = onDone })

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = []
    let iv: ReturnType<typeof setInterval> | undefined
    if (!reduce) {
      iv = setInterval(() => setOrder(shuffled(final)), 220)
      timers.push(setTimeout(() => { clearInterval(iv); setOrder(final); setSettled(true) }, 1500))
    }
    timers.push(setTimeout(() => done.current(), reduce ? 600 : 2500))
    return () => { clearInterval(iv); timers.forEach(clearTimeout) }
  }, [final, reduce])

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 grid place-items-center bg-slate-950/95 backdrop-blur">
      <div className="w-full max-w-md px-6">
        <h2 className="mb-6 text-center text-3xl font-black uppercase tracking-tight text-gold">{settled ? 'Reihenfolge steht!' : 'Auslosung …'}</h2>
        <ol className="space-y-2">
          {order.map((it, i) => (
            <motion.li key={it.id} layout transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className={`flex items-center gap-4 rounded-xl border px-5 py-3 text-lg font-bold ${settled ? 'border-gold/60 bg-gold/10' : 'border-white/15 bg-slate-900'}`}>
              <span className="w-6 text-gold tabular-nums">{settled ? i + 1 : '?'}</span>{it.name}
            </motion.li>
          ))}
        </ol>
      </div>
    </motion.div>
  )
}

export function SetupScreen({ api }: { api: DraftApi }) {
  const { index, dataset, edition, saved } = api
  const [names, setNames] = useState<string[]>(['', ''])
  const [minOverall, setMinOverall] = useState(80)
  const [benchSize, setBenchSize] = useState(7)
  const [jokers, setJokers] = useState(1)
  const [includeWomen, setIncludeWomen] = useState(false)
  const [draw, setDraw] = useState<{ config: DraftConfig; final: DrawItem[] } | null>(null)

  const hasWomen = useMemo(() => !!dataset?.players.some((p) => p.gender === 'W'), [dataset])
  const women = hasWomen && includeWomen
  const stats = useMemo(() => (dataset ? poolStats(dataset.players, minOverall, women) : null), [dataset, minOverall, women])
  const filled = names.map((n, i) => n.trim() || `Spieler ${i + 1}`)
  const tooSmall = stats ? stats.smallest.count < 2 * names.length : false

  const setName = (i: number, v: string) => setNames((ns) => ns.map((n, j) => (j === i ? v : n)))
  const addName = () => setNames((ns) => (ns.length < MAX_NAMES ? [...ns, ''] : ns))

  const begin = () => {
    if (!edition || !dataset) return
    if (saved && !confirm('Es gibt einen laufenden Draft. Neu starten und den alten verwerfen?')) return
    const config: DraftConfig = { edition, minOverall, includeWomen: women, benchSize, jokers, seed: Math.floor(Math.random() * 2 ** 32) }
    const preview = createDraft(config, filled)
    setDraw({ config, final: preview.participants.map((p) => ({ id: p.id, name: p.name })) })
  }

  const savedNames = saved?.current.participants.map((p) => p.name).join(', ')
  const savedRound = saved ? Math.min(saved.current.round, totalRounds(saved.current)) : 0

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <motion.h1 initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="mb-8 text-center text-6xl font-black uppercase tracking-tight text-gold drop-shadow-[0_0_28px_#f5c542aa] sm:text-7xl">
        FC Draft
      </motion.h1>

      {saved && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neon/50 bg-neon/10 p-4">
          <div>
            <div className="font-black uppercase text-neon">Laufender Draft</div>
            <div className="text-sm text-white/80">
              {saved.current.phase === 'finished' ? 'Abgeschlossen' : saved.current.phase === 'formation' ? 'Formationswahl' : `Runde ${savedRound}/${totalRounds(saved.current)}`} – {savedNames}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className={BTN} onClick={api.resume}>Fortsetzen</button>
            <button type="button" className="rounded-xl border border-alert/60 px-4 py-3 font-bold text-alert hover:bg-alert/15"
              onClick={() => { if (confirm('Laufenden Draft wirklich verwerfen?')) api.discardSaved() }}>Verwerfen</button>
          </div>
        </div>
      )}

      <div className="space-y-7 rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur">
        <section>
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Edition</h2>
          <div className="inline-flex rounded-xl bg-slate-950 p-1">
            {index?.map((e) => (
              <button key={e.edition} type="button" onClick={() => api.selectEdition(e.edition)}
                className={`rounded-lg px-4 py-2 text-sm font-bold transition ${e.edition === edition ? 'bg-gold text-slate-950' : 'text-white/70 hover:text-white'}`}>
                {e.label}
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Teilnehmer</h2>
          <div className="space-y-2">
            {names.map((n, i) => (
              <div key={i} className="flex gap-2">
                <input value={n} onChange={(e) => setName(i, e.target.value)} placeholder={`Spieler ${i + 1}`} maxLength={24}
                  autoFocus={i === names.length - 1 && names.length > 2}
                  onKeyDown={(e) => { if (e.key === 'Enter' && i === names.length - 1) addName() }}
                  className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-gold" />
                <button type="button" aria-label="Entfernen" disabled={names.length <= 2}
                  onClick={() => setNames((ns) => ns.filter((_, j) => j !== i))}
                  className="w-12 rounded-xl border border-white/15 text-xl text-white/60 hover:border-alert hover:text-alert disabled:opacity-30">×</button>
              </div>
            ))}
          </div>
          <button type="button" onClick={addName} disabled={names.length >= MAX_NAMES}
            className="mt-2 text-sm font-bold text-gold hover:underline disabled:opacity-30">+ Teilnehmer</button>
        </section>

        <section>
          <h2 className="mb-2 flex justify-between text-sm font-black uppercase tracking-widest text-white/60">
            <span>Mindest-Rating</span><span className="text-gold tabular-nums">{minOverall}</span>
          </h2>
          <input type="range" min={70} max={90} value={minOverall} onChange={(e) => setMinOverall(Number(e.target.value))} className="w-full accent-[#f5c542]" />
          <p className="mt-1 text-sm text-white/70">
            {stats ? <><b className="tabular-nums">{stats.total}</b> Spieler im Pool · kleinster Positionspool: <b>{stats.smallest.position}</b> ({stats.smallest.count})</> : 'Lade Spielerdaten …'}
          </p>
          {tooSmall && <p className="mt-1 rounded-lg bg-yellow-400/15 px-3 py-1.5 text-sm font-semibold text-yellow-300">Schwelle senken empfohlen</p>}
        </section>

        <section>
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Bankplätze</h2>
          <div className="flex items-center gap-4">
            <button type="button" aria-label="weniger" onClick={() => setBenchSize((b) => Math.max(0, b - 1))} className="size-10 rounded-lg border border-white/20 text-xl hover:border-gold">−</button>
            <span className="w-8 text-center text-2xl font-black tabular-nums">{benchSize}</span>
            <button type="button" aria-label="mehr" onClick={() => setBenchSize((b) => Math.min(12, b + 1))} className="size-10 rounded-lg border border-white/20 text-xl hover:border-gold">+</button>
            <span className="text-sm text-white/70">Insgesamt <b className="tabular-nums">{11 + benchSize}</b> Runden</span>
          </div>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Joker pro Spieler</h2>
          <div className="flex items-center gap-4">
            <button type="button" aria-label="weniger" onClick={() => setJokers((j) => Math.max(0, j - 1))} className="size-10 rounded-lg border border-white/20 text-xl hover:border-gold">−</button>
            <span className="w-8 text-center text-2xl font-black tabular-nums">{jokers}</span>
            <button type="button" aria-label="mehr" onClick={() => setJokers((j) => Math.min(3, j + 1))} className="size-10 rounded-lg border border-white/20 text-xl hover:border-gold">+</button>
            <span className="text-sm text-white/70">Neu ziehen eines Packs</span>
          </div>
        </section>

        {hasWomen && (
          <label className="flex cursor-pointer items-center gap-3">
            <input type="checkbox" checked={includeWomen} onChange={(e) => setIncludeWomen(e.target.checked)} className="size-5 accent-[#f5c542]" />
            <span className="font-semibold">Spielerinnen einbeziehen</span>
          </label>
        )}

        <button type="button" disabled={!dataset} onClick={begin} className={`${BTN} w-full text-lg uppercase`}>
          {dataset ? 'Draft starten' : 'Lade Spielerdaten …'}
        </button>
      </div>

      <AnimatePresence>
        {draw && <Draw final={draw.final} onDone={() => api.start(draw.config, filled)} />}
      </AnimatePresence>
    </div>
  )
}
