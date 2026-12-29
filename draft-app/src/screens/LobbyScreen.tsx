import { useState } from 'react'
import { motion } from 'motion/react'
import type { OnlineInfo } from '../app/useOnlineDraft.ts'
import { seatsOf } from '../net/room.ts'

const BTN = 'rounded-xl bg-gold px-6 py-3 font-bold text-slate-950 shadow-[0_0_24px_#f5c54266] transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100'

interface Props { online: OnlineInfo; onCopy: (text: string, okMessage: string) => void }

export function LobbyScreen({ online, onCopy }: Props) {
  const [name, setName] = useState('')
  const room = online.room!
  const seats = seatsOf(room)
  const taken = Object.keys(seats).length
  const full = taken >= room.seatCount

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <motion.h1 initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
        className="text-center text-4xl font-black uppercase tracking-tight text-gold drop-shadow-[0_0_28px_#f5c542aa] sm:text-5xl">
        Warten auf Mitspieler
      </motion.h1>
      <div className="mt-2 text-center text-2xl font-black tabular-nums text-white/80">{taken} / {room.seatCount}</div>

      <div className="mt-8 space-y-7 rounded-3xl border border-white/10 bg-slate-900/70 p-6 backdrop-blur">
        <section>
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Link für die anderen</h2>
          <div className="break-all rounded-xl border border-gold/40 bg-slate-950 px-4 py-3 text-lg font-bold text-gold">{online.link}</div>
          <button type="button" className={`${BTN} mt-3 w-full`} onClick={() => onCopy(online.link, 'Link kopiert – jetzt in Teams schicken')}>
            Link kopieren
          </button>
        </section>

        <section>
          <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Plätze</h2>
          <ol className="space-y-2">
            {Array.from({ length: room.seatCount }, (_, i) => {
              const seat = seats[String(i)]
              const mine = online.mySeat === i
              return (
                <li key={i} className={`flex items-center gap-4 rounded-xl border px-5 py-3 text-lg font-bold ${mine ? 'border-gold/60 bg-gold/10' : 'border-white/15 bg-slate-950'}`}>
                  <span className="w-6 text-gold tabular-nums">{i + 1}</span>
                  {seat
                    ? <span className="flex-1">{seat.name}</span>
                    : <span className="flex-1 animate-pulse text-white/40">frei</span>}
                  {mine && <span className="rounded-md bg-gold px-2 py-0.5 text-xs font-black uppercase text-slate-950">Du</span>}
                </li>
              )
            })}
          </ol>
        </section>

        {online.mySeat === null && !full && (
          <section>
            <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Dein Name</h2>
            <div className="flex gap-2">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Dein Name" maxLength={24} autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter' && name.trim()) online.join(name) }}
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950 px-4 py-3 outline-none focus:border-gold" />
              <button type="button" className={BTN} disabled={!name.trim()} onClick={() => online.join(name)}>Platz nehmen</button>
            </div>
          </section>
        )}

        {online.personalLink && (
          <section>
            <h2 className="mb-2 text-sm font-black uppercase tracking-widest text-white/60">Dein persönlicher Link (zum Weitermachen auf einem anderen Gerät)</h2>
            <button type="button" onClick={() => onCopy(online.personalLink!, 'Persönlicher Link kopiert – nicht weitergeben')}
              className="rounded-xl border border-white/30 px-6 py-3 font-bold text-white/80 transition hover:bg-white/10">
              Persönlichen Link kopieren
            </button>
          </section>
        )}
      </div>
    </div>
  )
}
