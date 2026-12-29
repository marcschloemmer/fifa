import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import confetti from 'canvas-confetti'
import { toPng } from 'html-to-image'
import type { Dataset, Player } from '../data/types.ts'
import { imageUrl } from '../data/normalize.ts'
import { startingXiAverage } from '../draft/engine.ts'
import type { DraftState } from '../draft/engine.ts'
import { getFormation } from '../draft/formations.ts'
import { ExportSheet } from '../components/ExportSheet.tsx'
import { Pitch } from '../components/Pitch.tsx'
import { PlayerCard } from '../components/PlayerCard.tsx'
import { allTeamsToText } from '../ui/exportText.ts'
import type { DraftApi } from '../app/useDraft.ts'

interface Props { state: DraftState; dataset: Dataset; byId: Map<string, Player>; api: DraftApi; online?: boolean }

const PODIUM = [
  { place: 1, h: 'h-48', cls: 'from-yellow-200 via-amber-400 to-yellow-600 text-amber-950' },
  { place: 2, h: 'h-36', cls: 'from-slate-100 to-slate-400 text-slate-900' },
  { place: 3, h: 'h-28', cls: 'from-amber-600 to-amber-900 text-amber-50' },
] as const

export function FinishScreen({ state, dataset, byId, api, online = false }: Props) {
  const reduce = useReducedMotion()
  const [tab, setTab] = useState(0)
  const sheet = useRef<HTMLDivElement>(null)
  const ranked = useMemo(
    () => [...state.participants].sort((a, b) => startingXiAverage(b, byId) - startingXiAverage(a, byId)),
    [state.participants, byId],
  )
  const [dateLabel] = useState(() => new Date().toLocaleDateString('de-DE'))

  useEffect(() => {
    if (reduce) return
    const t = [
      setTimeout(() => confetti({ particleCount: 160, spread: 100, origin: { x: 0.25, y: 0.6 }, colors: ['#f5c542', '#39ff88', '#ffffff'] }), 300),
      setTimeout(() => confetti({ particleCount: 160, spread: 100, origin: { x: 0.75, y: 0.6 }, colors: ['#f5c542', '#e879f9', '#ffffff'] }), 900),
    ]
    return () => t.forEach(clearTimeout)
  }, [reduce])

  const copyText = async () => {
    try {
      await navigator.clipboard.writeText(allTeamsToText(state.participants, byId, dataset.label))
      api.notify('Kopiert – jetzt in Teams einfügen')
    } catch {
      api.notify('Kopieren nicht möglich – Zwischenablage blockiert')
    }
  }

  const saveImage = async () => {
    if (!sheet.current) return
    try {
      const url = await toPng(sheet.current, { pixelRatio: 2, backgroundColor: '#020617', style: { position: 'static', left: '0', top: '0' } })
      const a = document.createElement('a')
      a.href = url
      a.download = `fc-draft-${new Date().toISOString().slice(0, 10)}.png`
      document.body.appendChild(a)
      a.click()
      a.remove()
    } catch {
      api.notify('Bild-Export fehlgeschlagen – nutze „Als Text kopieren“')
    }
  }

  const team = state.participants[tab] ?? state.participants[0]!
  const formation = team.formationId ? getFormation(team.formationId) : null
  const lineupPlayers = Object.values(team.lineup).map((id) => byId.get(id)).filter((x): x is Player => !!x)
  const topPlayer = lineupPlayers.reduce<Player | undefined>((a, b) => (!a || b.overall > a.overall ? b : a), undefined)
  const benchPlayers = team.bench.map((id) => byId.get(id)).filter((x): x is Player => !!x)
  const podium = ranked.slice(0, 3)
  // visuelle Reihenfolge: 2 – 1 – 3
  const podiumOrder = [podium[1], podium[0], podium[2]].map((p, i) => (p ? { p, place: [2, 1, 3][i]! } : null)).filter((x) => x !== null)

  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <motion.h1 initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}
        className="text-center text-5xl font-black uppercase tracking-tight text-gold drop-shadow-[0_0_28px_#f5c542aa] sm:text-6xl">
        Draft abgeschlossen
      </motion.h1>

      <div className="mt-10 flex items-end justify-center gap-3">
        {podiumOrder.map(({ p, place }) => {
          const cfg = PODIUM[place - 1]!
          return (
            <motion.div key={p.id} className="w-44 text-center"
              initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: reduce ? 0 : (3 - place) * 0.6 + 0.3, type: 'spring', stiffness: 120, damping: 16 }}>
              <div className="truncate text-lg font-black">{p.name}</div>
              <div className="mb-2 text-2xl font-black tabular-nums text-neon">Ø {startingXiAverage(p, byId)}</div>
              <div className={`${cfg.h} grid place-items-center rounded-t-xl bg-gradient-to-b ${cfg.cls} text-6xl font-black shadow-lg`}>{place}</div>
            </motion.div>
          )
        })}
      </div>

      <div className="mt-12 flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {state.participants.map((p, i) => (
          <button key={p.id} type="button" onClick={() => setTab(i)}
            className={`rounded-lg px-4 py-2 font-bold transition ${i === tab ? 'bg-gold text-slate-950' : 'bg-slate-900 text-white/70 hover:text-white'}`}>
            {p.name}
          </button>
        ))}
      </div>

      <motion.div key={team.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        {formation && (
          <Pitch formation={formation} lineup={team.lineup} byId={byId} imageTemplate={dataset.imageTemplate} glowPlayerId={topPlayer?.id} />
        )}
        <div className="space-y-5">
          <div className="rounded-2xl border border-white/10 bg-slate-900/70 p-5 text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-white/50">{formation?.name} · Ø Startelf</div>
            <div className="text-5xl font-black tabular-nums text-neon">{startingXiAverage(team, byId)}</div>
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

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={copyText} className="rounded-xl bg-gold px-6 py-3 font-bold text-slate-950 shadow-[0_0_24px_#f5c54266] transition hover:scale-105">Als Text kopieren</button>
        <button type="button" onClick={saveImage} className="rounded-xl bg-gold px-6 py-3 font-bold text-slate-950 shadow-[0_0_24px_#f5c54266] transition hover:scale-105">Als Bild speichern</button>
        {online ? (
          <button type="button" onClick={api.reset}
            className="rounded-xl border border-white/30 px-6 py-3 font-bold text-white/80 transition hover:bg-white/10">Zur Startseite</button>
        ) : (
          <button type="button" onClick={() => { if (confirm('Neuen Draft starten? Die aktuellen Teams gehen verloren.')) api.reset() }}
            className="rounded-xl border border-alert/60 px-6 py-3 font-bold text-alert transition hover:bg-alert/15">Neuer Draft</button>
        )}
      </div>

      <ExportSheet ref={sheet} participants={state.participants} byId={byId} editionLabel={dataset.label} dateLabel={dateLabel} />
    </div>
  )
}
