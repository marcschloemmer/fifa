import { useEffect } from 'react'
import { AnimatePresence, motion } from 'motion/react'

interface Props { message: string | null; onClose: () => void }

export function Toast({ message, onClose }: Props) {
  useEffect(() => {
    if (!message) return
    const t = setTimeout(onClose, 4000)
    return () => clearTimeout(t)
  }, [message, onClose])
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex justify-center">
      <AnimatePresence>
        {message && (
          <motion.div key={message} role="status"
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }}
            className="pointer-events-auto rounded-xl border border-gold/50 bg-slate-900/95 px-5 py-3 font-semibold shadow-2xl">
            {message}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
