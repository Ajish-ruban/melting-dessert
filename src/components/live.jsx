import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Icon, haptic } from './ui.jsx'
import { useStore } from '../data/store.jsx'

function chime() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[880, 1320].forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.value = f
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.14)
      g.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + i * 0.14 + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.14 + 0.3)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + i * 0.14); o.stop(ctx.currentTime + i * 0.14 + 0.32)
    })
  } catch { /* audio blocked */ }
}

export const openTarget = (n) => (n.orderId ? `/orders/${n.orderId}` : n.link || '/notifications')

/* Watches my notifications and pops a banner (plus sound / system alert) when a new one arrives. */
export function LiveNotifier() {
  const { myNotifications, me, markRead } = useStore()
  const nav = useNavigate()
  const seen = useRef(null)
  const timer = useRef()
  const [banner, setBanner] = useState(null)

  useEffect(() => { seen.current = null }, [me?.id])
  useEffect(() => {
    const ids = new Set(myNotifications.map((n) => n.id))
    if (seen.current === null) { seen.current = ids; return }
    const fresh = myNotifications.filter((n) => !seen.current.has(n.id))
    seen.current = ids
    if (!fresh.length) return
    const n = fresh[0]
    haptic([40, 60, 40])
    chime()
    setBanner({ ...n, more: fresh.length - 1 })
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setBanner(null), 5500)
    if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
      try { new Notification(n.title, { body: n.body, tag: n.id }) } catch { /* unsupported */ }
    }
  }, [myNotifications])

  const open = () => { markRead([banner.id]); nav(openTarget(banner)); setBanner(null) }

  return (
    <div className="fixed top-0 inset-x-0 z-[70] flex justify-center pointer-events-none px-3 pt-[calc(env(safe-area-inset-top)+10px)]">
      <AnimatePresence>
        {banner && (
          <motion.button
            key={banner.id}
            initial={{ y: -90, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -80, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            drag="y" dragConstraints={{ top: 0, bottom: 0 }} onDragEnd={(_, i) => i.offset.y < -30 && setBanner(null)}
            onClick={open}
            className="pointer-events-auto w-full max-w-md flex items-start gap-3 text-left bg-fg text-bg rounded-[22px] p-3.5 shadow-2xl"
          >
            <span className="w-10 h-10 rounded-full bg-salmon text-tile-fg grid place-items-center shrink-0"><Icon name="bell" size={20} /></span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold truncate">{banner.title}</span>
              <span className="block text-sm opacity-75 line-clamp-2">{banner.body}{banner.more > 0 && ` · +${banner.more} more`}</span>
            </span>
            <span className="text-xs opacity-60 mt-0.5">now</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}
