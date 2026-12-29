import { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'

function shuffled<T>(a: T[]): T[] {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j]!, r[i]!] }
  return r
}

export interface DrawItem { id: string; name: string }

export function Draw({ final, onDone }: { final: DrawItem[]; onDone: () => void }) {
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
