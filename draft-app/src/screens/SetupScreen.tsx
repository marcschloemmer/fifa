import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { DraftApi } from '../app/useDraft.ts'
import { saveRoomToken } from '../app/useOnlineDraft.ts'
import { Draw } from '../components/Draw.tsx'
import type { DrawItem } from '../components/Draw.tsx'
import { createDraft, totalRounds } from '../draft/engine.ts'
import type { DraftConfig } from '../draft/engine.ts'
import { createRoom, newRoomId, newToken } from '../net/room.ts'
import { firebaseStore } from '../net/firebaseStore.ts'
import { poolStats } from '../ui/pool.ts'

const MAX_NAMES = 10
const BTN = 'rounded-xl bg-gold px-6 py-3 font-bold text-slate-950 shadow-[0_0_24px_#f5c54266] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100'

export function SetupScreen({ api }: { api: DraftApi }) {
  const { index, dataset, edition, saved } = api
  const [names, setNames] = useState<string[]>(['', ''])
  const [minOverall, setMinOverall] = useState(80)
  const [benchSize, setBenchSize] = useState(7)
  const [jokers, setJokers] = useState(1)
  const [includeWomen, setIncludeWomen] = useState(false)
  const [draw, setDraw] = useState<{ config: DraftConfig; final: DrawItem[] } | null>(null)
  const [mode, setMode] = useState<'local' | 'online'>('local')
  const [seatCount, setSeatCount] = useState(4)
  const [myName, setMyName] = useState('')
  const [creating, setCreating] = useState(false)
  const online = mode === 'online'

  const hasWomen = useMemo(() => !!dataset?.players.some((p) => p.gender === 'W'), [dataset])
  const women = hasWomen && includeWomen
  const stats = useMemo(() => (dataset ? poolStats(dataset.players, minOverall, women) : null), [dataset, minOverall, women])
  const filled = names.map((n, i) => n.trim() || `Spieler ${i + 1}`)
  const tooSmall = stats ? stats.smallest.count < 2 * (online ? seatCount : names.length) : false

  const setName = (i: number, v: string) => setNames((ns) => ns.map((n, j) => (j === i ? v : n)))
  const addName = () => setNames((ns) => (ns.length < MAX_NAMES ? [...ns, ''] : ns))

  const begin = () => {
    if (!edition || !dataset) return
    if (saved && !confirm('Es gibt einen laufenden Draft. Neu starten und den alten verwerfen?')) return
    const config: DraftConfig = { edition, minOverall, includeWomen: women, benchSize, jokers, seed: Math.floor(Math.random() * 2 ** 32) }
    const preview = createDraft(config, filled)
    setDraw({ config, final: preview.participants.map((p) => ({ id: p.id, name: p.name })) })
  }

  const createOnline = async () => {
    if (!edition || !dataset || creating) return
    if (!myName.trim()) { api.notify('Bitte einen Namen eingeben.'); return }
    const config: DraftConfig = { edition, minOverall, includeWomen: women, benchSize, jokers, seed: Math.floor(Math.random() * 2 ** 32) }
    setCreating(true)
    try {
      const roomId = newRoomId()
      const token = newToken()
      const room = createRoom({ config, seatCount, creatorName: myName, creatorToken: token, now: Date.now() })
      await firebaseStore().create(roomId, room)
      saveRoomToken(roomId, token)
      location.hash = '#raum=' + roomId
    } catch (e) {
      api.notify(e instanceof Error ? e.message : String(e))
      setCreating(false)
    }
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
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Modus</h2>
          <div className="inline-flex flex-wrap rounded-xl bg-slate-950 p-1">
            {([['local', 'An einem Bildschirm'], ['online', 'Online (jeder am eigenen Gerät)']] as const).map(([m, label]) => (
              <button key={m} type="button" onClick={() => setMode(m)}
                className={`rounded-lg px-4 py-2 text-sm font-bold transition ${m === mode ? 'bg-gold text-slate-950' : 'text-white/70 hover:text-white'}`}>
                {label}
              </button>
            ))}
          </div>
        </section>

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

        {online ? (
          <section className="space-y-5">
            <div>
              <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Teilnehmer</h2>
              <div className="flex items-center gap-4">
                <button type="button" aria-label="weniger" onClick={() => setSeatCount((n) => Math.max(2, n - 1))} className="size-10 rounded-lg border border-white/20 text-xl hover:border-gold">−</button>
                <span className="w-8 text-center text-2xl font-black tabular-nums">{seatCount}</span>
                <button type="button" aria-label="mehr" onClick={() => setSeatCount((n) => Math.min(MAX_NAMES, n + 1))} className="size-10 rounded-lg border border-white/20 text-xl hover:border-gold">+</button>
                <span className="text-sm text-white/70">Die anderen kommen per Link dazu</span>
              </div>
            </div>
            <div>
              <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Dein Name</h2>
              <input value={myName} onChange={(e) => setMyName(e.target.value)} placeholder="Dein Name" maxLength={24}
                className="w-full rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-gold" />
            </div>
          </section>
        ) : (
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
        )}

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

        {online ? (
          <button type="button" disabled={!dataset || creating} onClick={createOnline} className={`${BTN} w-full text-lg uppercase`}>
            {!dataset ? 'Lade Spielerdaten …' : creating ? 'Erstelle …' : 'Online-Draft erstellen'}
          </button>
        ) : (
          <button type="button" disabled={!dataset} onClick={begin} className={`${BTN} w-full text-lg uppercase`}>
            {dataset ? 'Draft starten' : 'Lade Spielerdaten …'}
          </button>
        )}
      </div>

      <AnimatePresence>
        {draw && <Draw final={draw.final} onDone={() => api.start(draw.config, filled)} />}
      </AnimatePresence>
    </div>
  )
}
