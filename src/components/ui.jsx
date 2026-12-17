import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, animate, motion, useMotionValueEvent, useScroll } from 'framer-motion'
import { useStore } from '../data/store.jsx'

/* ───────── Motion presets ───────── */
export const spring = { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }
export const softSpring = { type: 'spring', stiffness: 260, damping: 30 }
export const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } } }
export const itemVariants = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: softSpring } }

export const haptic = (ms = 10) => { try { navigator.vibrate?.(ms) } catch { /* unsupported */ } }

/* ───────── Theme (light / dark, follows system until the user picks) ───────── */
const ThemeCtx = createContext({ theme: 'dark', toggle: () => {} })
export const useTheme = () => useContext(ThemeCtx)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'))
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#14100d' : '#f7f2ec')
  }, [theme])
  const toggle = useCallback(() => {
    haptic()
    setTheme((t) => (t === 'dark' ? 'light' : 'dark'))
  }, [])
  return <ThemeCtx.Provider value={{ theme, toggle }}>{children}</ThemeCtx.Provider>
}

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  return (
    <IconButton onClick={toggle} label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ rotate: -90, scale: 0.5, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 90, scale: 0.5, opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="grid place-items-center"
        >
          <Icon name={theme === 'dark' ? 'sun' : 'moon'} size={20} />
        </motion.span>
      </AnimatePresence>
    </IconButton>
  )
}

/* ───────── Icons ───────── */
const paths = {
  back: 'M19 12H5M11 18l-6-6 6-6',
  undo: 'M3 12a9 9 0 1 0 2.64-6.36L3 8.27M3 3v5.27h5.27',
  home: 'M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1z',
  store: 'M4 10v10h16V10M3 6l2-3h14l2 3v1.5a2.5 2.5 0 01-4.5 1.5 2.5 2.5 0 01-4.5 0 2.5 2.5 0 01-4.5 0A2.5 2.5 0 013 7.5zM9.5 20v-5h5v5',
  plus: 'M12 5v14M5 12h14',
  box: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8',
  clipboard: 'M9 4h6v3H9zM7 5H5v16h14V5h-2M9 12h6M9 16h4',
  chart: 'M5 20V12M10 20V6M15 20v-9M20 20V4',
  search: 'M11 18a7 7 0 100-14 7 7 0 000 14zM21 21l-4.3-4.3',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  rupee: 'M7 4h10M7 8.5h10M14 4c2.5 0 3 2.2 3 4.5S15 13 12 13H7l8 7',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chevron: 'M9 6l6 6-6 6',
  arrowRight: 'M5 12h14M13 6l6 6-6 6',
  x: 'M6 6l12 12M18 6L6 18',
  minus: 'M5 12h14',
  edit: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4',
  filter: 'M3 5h18l-7 8.5V20l-4-2v-4.5z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  truck: 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3zM17.5 19a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  bell: 'M6 16v-5a6 6 0 1112 0v5l2 2H4zM10 21h4',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 17a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  pin: 'M12 21s-7-6.2-7-11.5A7 7 0 0119 9.5C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  nav: 'M12 3l7 18-7-4-7 4z',
  user: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21a8 8 0 0116 0',
  users: 'M9 11a4 4 0 100-8 4 4 0 000 8zM2 21a7 7 0 0114 0M16 3.5a4 4 0 010 7.5M18 14a7 7 0 014 7',
  logout: 'M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10',
  wallet: 'M3 7h16v13H3zM3 7l12-4v4M15 13.5h4',
  cart: 'M3 4h2.5l2.2 11h10.6L20 7H7M9.5 20a1 1 0 100-2 1 1 0 000 2zM17 20a1 1 0 100-2 1 1 0 000 2z',
  chef: 'M7 14v6h10v-6M7 14a4 4 0 01-.5-7.9A4.5 4.5 0 0112 3a4.5 4.5 0 015.5 3.1A4 4 0 0117 14zM7 17h10',
  layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5',
  receipt: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3',
  alert: 'M12 4l9 16H3zM12 10v4M12 17v.5',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
  upload: 'M12 16V4M7 9l5-5 5 5M4 20h16',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6zM9 12l2 2 4-4',
  refresh: 'M20 11a8 8 0 10-2.3 5.7M20 4v7h-7',
  menu: 'M5 4h14v4H5zM5 12h14M5 16h14M5 20h9',
}
export function Icon({ name, size = 22, stroke = 1.8, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}

export function IconButton({ onClick, label, children, variant = 'surface' }) {
  const v = { surface: 'bg-surface text-fg shadow-card ring-1 ring-line', lavender: 'bg-primary text-on-primary', glass: 'bg-white/15 text-white ring-1 ring-white/20' }
  return (
    <motion.button whileTap={{ scale: 0.88 }} transition={spring} onClick={onClick} aria-label={label} className={`w-11 h-11 rounded-full grid place-items-center shrink-0 ${v[variant]}`}>
      {children}
    </motion.button>
  )
}

/* ───────── Page shell ───────── */
export function Page({ title, back, action, children, center, bell = true, narrow = false, greet }) {
  const nav = useNavigate()
  const { scrollY } = useScroll()
  const [scrolled, setScrolled] = useState(false)
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 8))
  const centered = center ?? !!back
  const { me } = useStore()

  return (
    <motion.div className={narrow ? 'max-w-2xl mx-auto' : ''} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
      <header className={`sticky top-0 z-30 transition-all duration-300 ${scrolled ? 'bg-bg/80 backdrop-blur-xl shadow-[0_1px_0_var(--line)]' : ''}`}>
        <div className="flex items-center gap-3 h-16 px-4 pt-[env(safe-area-inset-top)] box-content">
          {back && (
            <IconButton onClick={() => nav(-1)} label="Go back"><Icon name="back" size={20} stroke={2} /></IconButton>
          )}
          {greet && me ? (
            <div className="flex-1 flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold text-lg shrink-0">{me.name[0]}</span>
              <div className="min-w-0">
                <p className="text-[13px] text-muted leading-tight">{greeting()}</p>
                <p className="font-bold text-[17px] leading-tight truncate">{me.name}</p>
              </div>
            </div>
          ) : (
            <h1 className={`flex-1 min-w-0 leading-tight line-clamp-2 break-words font-bold tracking-tight ${centered ? 'text-center text-lg md:text-left md:text-2xl' : 'text-[24px] sm:text-[26px] lg:text-[30px]'}`}>{title}</h1>
          )}
          <div className={`flex gap-2 ${back && !action && !(me && bell) ? 'w-11' : ''}`}>{me && bell && <Bell />}{action}</div>
        </div>
      </header>
      <div className="px-4 pb-6">{children}</div>
    </motion.div>
  )
}

export const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

/* Chocolate hero card: label, big number, sub line, optional stats strip */
export function Hero({ label, value, format, sub, stats = [], children, className = '' }) {
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={softSpring}
      className={`hero-grain relative overflow-hidden rounded-[28px] bg-cocoa text-[#fbf4ec] p-5 pb-4 shadow-[0_8px_18px_-12px_rgb(58_35_24/0.45)] ${className}`}>
      <p className="text-[14px] opacity-70 font-medium">{label}</p>
      <p className="text-[40px] leading-[1.1] font-extrabold tracking-tight mt-1"><AnimatedNumber value={value} format={format} /></p>
      {sub && <p className="text-[13px] opacity-70 mt-1">{sub}</p>}
      {stats.length > 0 && (
        <div className="mt-4 grid rounded-[20px] bg-white/[0.08] ring-1 ring-white/10" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0,1fr))` }}>
          {stats.map((x, i) => (
            <button key={x.label} onClick={x.onClick} className={`py-3 px-2 text-center ${i ? 'border-l border-white/10' : ''}`}>
              <p className="text-[11px] opacity-60 font-medium truncate">{x.label}</p>
              <p className="text-[18px] font-bold mt-0.5 tabular-nums truncate"><AnimatedNumber value={x.value} format={x.format} /></p>
            </button>
          ))}
        </div>
      )}
      {children}
    </motion.div>
  )
}

/* ───────── Surfaces ───────── */
export function Card({ className = '', children, onClick, ...p }) {
  return (
    <motion.div
      onClick={onClick}
      whileTap={onClick ? { scale: 0.98 } : undefined}
      transition={spring}
      className={`bg-surface rounded-[22px] shadow-card ring-1 ring-line ${onClick ? 'cursor-pointer' : ''} ${className}`}
      {...p}
    >
      {children}
    </motion.div>
  )
}

/* Coloured feature tile (lavender / lime / salmon) */
export function Tile({ tone = 'lavender', icon, label, value, format, onClick, hint }) {
  const tones = { lavender: 'bg-lavender', lime: 'bg-lime', salmon: 'bg-salmon', surface: 'bg-surface-2' }
  return (
    <motion.button
      variants={itemVariants}
      whileTap={onClick ? { scale: 0.97 } : undefined}
      onClick={onClick}
      className="w-full text-left rounded-[22px] p-4 bg-surface shadow-card ring-1 ring-line flex flex-col gap-3"
    >
      <span className={`w-10 h-10 rounded-full grid place-items-center text-tile-fg ${tones[tone]}`}><Icon name={icon} size={19} stroke={1.9} /></span>
      <div>
        <p className="text-[13px] text-muted font-medium leading-tight">{label}</p>
        <p className="text-[24px] font-bold leading-tight tracking-tight mt-0.5"><AnimatedNumber value={value} format={format} /></p>
        {hint && <p className="text-xs text-muted mt-0.5">{hint}</p>}
      </div>
    </motion.button>
  )
}

export function Section({ title, action, children, className = '' }) {
  return (
    <section className={`mt-7 ${className}`}>
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-[17px] font-bold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

/* ───────── Numbers ───────── */
export function AnimatedNumber({ value, format = (n) => n.toLocaleString('en-IN'), className = '' }) {
  const ref = useRef(null)
  const prev = useRef(0)
  useEffect(() => {
    const c = animate(prev.current, value, {
      duration: 0.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { if (ref.current) ref.current.textContent = format(Math.round(v)) },
    })
    prev.current = value
    return () => c.stop()
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  return <span ref={ref} className={`tabular-nums ${className}`}>{format(0)}</span>
}

/* Animated liquid background (CSS-only, GPU transforms) */
export function LiquidBackground() {
  return null
}

/* ───────── Small pieces ───────── */
export function Pill({ children, tone = 'lime', className = '' }) {
  const t = { lime: 'bg-lime', salmon: 'bg-salmon', lavender: 'bg-lavender', muted: 'bg-surface-2 !text-muted' }
  return <span className={`inline-flex items-center text-[12px] font-semibold px-2.5 py-1 rounded-full text-tile-fg whitespace-nowrap ${t[tone]} ${className}`}>{children}</span>
}

export function StoreIcon({ size = 48, src }) {
  if (src) return <img src={src} alt="" className="rounded-2xl object-cover shrink-0" style={{ width: size, height: size }} />
  return (
    <div className="rounded-2xl grid place-items-center shrink-0 bg-lavender text-tile-fg" style={{ width: size, height: size }}>
      <Icon name="store" size={size * 0.5} stroke={1.7} />
    </div>
  )
}

export function Field({ label, hint, children }) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-muted mb-2 px-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-muted mt-1.5 px-1">{hint}</span>}
    </label>
  )
}

export const inputCls =
  'w-full h-14 rounded-[18px] bg-surface px-4 text-fg placeholder:text-muted outline-none ring-1 ring-line focus:ring-2 focus:ring-primary transition'

export function Button({ variant = 'lavender', className = '', children, ...p }) {
  const v = {
    lavender: 'bg-primary text-on-primary shadow-[0_12px_24px_-12px_rgb(58_35_24/0.6)]',
    lime: 'bg-primary text-on-primary shadow-[0_12px_24px_-12px_rgb(58_35_24/0.6)]',
    salmon: 'bg-primary text-on-primary shadow-[0_12px_24px_-12px_rgb(58_35_24/0.6)]',
    outline: 'bg-transparent text-fg ring-[1.5px] ring-line',
    surface: 'bg-surface text-fg shadow-card ring-1 ring-line',
  }
  return (
    <motion.button
      whileTap={{ scale: 0.97 }}
      transition={spring}
      className={`h-14 rounded-full px-6 text-[16px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-40 disabled:shadow-none ${v[variant]} ${className}`}
      {...p}
    >
      {children}
    </motion.button>
  )
}

export function Chip({ active, children, onClick, className = '' }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      data-active={!!active}
      aria-pressed={!!active}
      onClick={() => { haptic(); onClick?.() }}
      className={`h-10 px-4 rounded-full text-[14px] font-medium whitespace-nowrap transition-colors ${
        active ? 'bg-primary text-on-primary' : 'bg-surface text-fg ring-1 ring-line'
      } ${className}`}
    >
      {children}
    </motion.button>
  )
}

/* Segmented control with sliding pill */
export function Segmented({ options, value, onChange, id = 'seg', className = '' }) {
  return (
    <div className={`flex bg-surface-2 rounded-full p-1 ${className}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => { haptic(); onChange(o.value) }}
          className={`relative flex-1 h-10 text-[14px] font-medium rounded-full transition-colors ${value === o.value ? 'text-fg' : 'text-muted'}`}
        >
          {value === o.value && <motion.span layoutId={`${id}-pill`} transition={spring} className="absolute inset-0 bg-surface rounded-full shadow-card" />}
          <span className="relative z-10 inline-flex items-center gap-1.5 font-semibold">{o.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Empty({ icon = 'box', title, text }) {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="col-span-full text-center py-12">
      <div className="w-16 h-16 mx-auto rounded-full bg-surface-2 grid place-items-center text-muted"><Icon name={icon} size={28} /></div>
      <p className="font-semibold mt-4">{title}</p>
      {text && <p className="text-sm text-muted mt-1">{text}</p>}
    </motion.div>
  )
}

/* ───────── Bottom sheet ───────── */
export function useWide(query = '(min-width: 768px)') {
  const [wide, setWide] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const m = window.matchMedia(query)
    const on = () => setWide(m.matches)
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [query])
  return wide
}

export function Sheet({ open, onClose, title, children, footer }) {
  const wide = useWide()
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [open])
  // Portal to <body> so the sheet always sits above the tab bar and page transforms.
  return createPortal(
    <AnimatePresence>
      {open && (
        <>
          <motion.div className="fixed inset-0 z-[60] bg-black/45" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            role="dialog"
            aria-label={title}
            className={wide
              ? 'fixed z-[61] inset-0 m-auto h-fit w-[calc(100%-48px)] max-w-lg bg-bg rounded-[32px] max-h-[88dvh] flex flex-col shadow-2xl ring-1 ring-line overflow-hidden'
              : 'fixed z-[61] inset-x-0 bottom-0 max-w-md mx-auto bg-bg rounded-t-[28px] max-h-[92dvh] flex flex-col overflow-hidden'}
            initial={wide ? { opacity: 0, scale: 0.94, y: 20 } : { y: '100%' }}
            animate={wide ? { opacity: 1, scale: 1, y: 0 } : { y: 0 }}
            exit={wide ? { opacity: 0, scale: 0.96, y: 10 } : { y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag={wide ? false : 'y'}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 120 || i.velocity.y > 600) onClose() }}
          >
            {wide ? <div className="pt-4" /> : <div className="pt-2.5 pb-1 grid place-items-center cursor-grab"><span className="w-10 h-1 rounded-full bg-line" /></div>}
            <div className="px-5 pb-3 flex items-center justify-between gap-3">
              <h3 className="text-[19px] font-bold truncate">{title}</h3>
              <IconButton onClick={onClose} label="Close"><Icon name="x" size={18} /></IconButton>
            </div>
            <div className={`overflow-y-auto overscroll-contain px-4 ${footer ? 'pb-4' : 'pb-[calc(env(safe-area-inset-bottom)+20px)]'}`}>{children}</div>
            {footer && (
              <div className="px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+14px)] border-t border-line bg-bg">{footer}</div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>,
    document.body
  )
}

/* ───────── Horizontal scroll row with edge arrows ─────────
   Arrows (and a fade) appear only on the side that has more items hidden. */
export function ScrollRow({ children, className = '', gap = 'gap-2.5' }) {
  const ref = useRef(null)
  const [edge, setEdge] = useState({ l: false, r: false })
  const measure = useCallback(() => {
    const el = ref.current
    if (!el) return
    setEdge({ l: el.scrollLeft > 4, r: el.scrollLeft + el.clientWidth < el.scrollWidth - 4 })
  }, [])
  useEffect(() => {
    measure()
    const el = ref.current
    const ro = new ResizeObserver(measure)
    ro.observe(el); [...el.children].forEach((c) => ro.observe(c))
    return () => ro.disconnect()
  }, [measure, children])
  const go = (dir) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.7, behavior: 'smooth' })
  // Whenever the selected item changes (tapped here, or set from elsewhere such as
  // the summary cards above), slide it to the centre of the row.
  const center = useCallback((item, smooth = true) => {
    const el = ref.current
    if (!el || !item) return
    const box = el.getBoundingClientRect(), r = item.getBoundingClientRect()
    const left = el.scrollLeft + (r.left - box.left) - (box.width - r.width) / 2
    el.scrollTo({ left: Math.max(0, Math.min(left, el.scrollWidth - el.clientWidth)), behavior: smooth ? 'smooth' : 'auto' })
  }, [])
  const last = useRef(undefined)
  useEffect(() => {
    const el = ref.current
    const item = el?.querySelector(':scope > [data-active="true"], :scope > [aria-current="true"]')
    const idx = item ? [...el.children].indexOf(item) : -1
    if (idx === last.current) return
    const firstTime = last.current === undefined
    last.current = idx
    if (idx < 0) return
    requestAnimationFrame(() => center(item, !firstTime))
  })
  const Arrow = ({ dir }) => (
    <AnimatePresence>
      {(dir < 0 ? edge.l : edge.r) && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className={`absolute inset-y-0 ${dir < 0 ? '-left-4 pl-2 bg-gradient-to-r' : '-right-4 pr-2 bg-gradient-to-l justify-end'} w-16 from-bg via-bg/90 to-transparent flex items-center z-10 pointer-events-none`}>
          <button type="button" onClick={() => { haptic(); go(dir) }} aria-label={dir < 0 ? 'Scroll left' : 'Scroll right'}
            className="pointer-events-auto w-9 h-9 rounded-full bg-surface shadow-card ring-1 ring-line grid place-items-center text-fg">
            <Icon name="chevron" size={18} stroke={2.2} className={dir < 0 ? 'rotate-180' : ''} />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  )
  return (
    <div className={`relative ${className}`}>
      <div ref={ref} onScroll={measure} className={`relative -mx-4 px-4 flex ${gap} overflow-x-auto no-scrollbar pb-1 [&>*]:shrink-0`}>{children}</div>
      <Arrow dir={-1} />
      <Arrow dir={1} />
    </div>
  )
}

/* ───────── Confirm dialog ─────────
   const confirm = useConfirm()
   if (await confirm({ title, body, action: 'Delete' })) …  */
const ConfirmCtx = createContext(async () => true)
export const useConfirm = () => useContext(ConfirmCtx)

export function ConfirmProvider({ children }) {
  const [req, setReq] = useState(null)
  const ask = useCallback((opts) => new Promise((resolve) => { haptic(10); setReq({ ...opts, resolve }) }), [])
  const close = (ok) => { req?.resolve(ok); setReq(null) }
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <AnimatePresence>
        {req && (
          <motion.div key="confirm" className="fixed inset-0 z-[80] grid place-items-center p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => close(false)} />
            <motion.div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title"
              initial={{ scale: 0.92, y: 12 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 8 }} transition={spring}
              className="relative w-full max-w-sm bg-surface rounded-[28px] p-6 shadow-2xl ring-1 ring-line text-center">
              <span className="mx-auto w-14 h-14 rounded-full bg-[#e0553a]/12 text-[#c8432b] grid place-items-center"><Icon name={req.icon || 'trash'} size={24} stroke={2} /></span>
              <h2 id="confirm-title" className="mt-4 text-[19px] font-bold tracking-tight">{req.title || 'Are you sure?'}</h2>
              {req.body && <p className="mt-1.5 text-[14px] text-muted">{req.body}</p>}
              <div className="mt-6 grid grid-cols-2 gap-3">
                <button autoFocus onClick={() => close(false)} className="h-12 rounded-full font-semibold ring-[1.5px] ring-line">{req.cancel || 'Cancel'}</button>
                <button onClick={() => close(true)} className="h-12 rounded-full font-semibold bg-[#d6492f] text-white">{req.action || 'Delete'}</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </ConfirmCtx.Provider>
  )
}

/* ───────── Toasts ───────── */
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef()
  const show = useCallback((message, tone = 'lime') => {
    haptic(18)
    clearTimeout(timer.current)
    setToast({ message, tone, id: Date.now() })
    timer.current = setTimeout(() => setToast(null), 2400)
  }, [])
  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="fixed top-0 inset-x-0 z-[75] flex justify-center pointer-events-none pt-[calc(env(safe-area-inset-top)+12px)]">
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              initial={{ y: -40, opacity: 0, scale: 0.9 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: -30, opacity: 0, scale: 0.95 }}
              transition={spring}
              className="flex items-center gap-2.5 bg-fg text-bg pl-2 pr-4 py-2 rounded-full shadow-lg"
            >
              <span className={`w-7 h-7 rounded-full grid place-items-center text-tile-fg bg-lime`}>
                <Icon name="check" size={16} stroke={3} />
              </span>
              <span className="font-semibold text-sm">{toast.message}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToastCtx.Provider>
  )
}

/* ───────── Notifications bell (header) ───────── */
export function Bell() {
  const { unread } = useStore()
  const nav = useNavigate()
  return (
    <IconButton label={`Notifications, ${unread} unread`} onClick={() => { haptic(); nav('/notifications') }}>
      <span className="relative grid place-items-center">
        <Icon name="bell" size={20} />
        <AnimatePresence>
          {unread > 0 && (
            <motion.span key={unread} initial={{ scale: 0 }} animate={{ scale: [0, 1.35, 1] }} exit={{ scale: 0 }} transition={{ duration: 0.4 }}
              className="absolute -top-2.5 -right-3 min-w-[19px] h-[19px] px-1 rounded-full bg-[#e0553a] text-white text-[10px] font-bold grid place-items-center ring-2 ring-surface">
              {unread > 9 ? '9+' : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </IconButton>
  )
}

/* ───────── Photos ───────── */
// Downscale before storing so photos stay small (in memory now, cloud storage later).
export async function fileToDataUrl(file, max = 1000, quality = 0.72) {
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url })
    const k = Math.min(1, max / Math.max(img.width, img.height))
    const c = document.createElement('canvas')
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k)
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height)
    return c.toDataURL('image/jpeg', quality)
  } finally { URL.revokeObjectURL(url) }
}

export function PhotoInput({ value, onChange, label = 'Add photo', hint, aspect = 'aspect-[16/10]' }) {
  const ref = useRef(null)
  const [busy, setBusy] = useState(false)
  const confirm = useConfirm()
  const pick = async (e) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(true)
    try { onChange(await fileToDataUrl(f)) } catch { /* not an image */ } finally { setBusy(false) }
  }
  return (
    <div className={`relative ${aspect} rounded-[24px] overflow-hidden bg-surface shadow-card ring-1 ring-line`}>
      {value ? (
        <>
          <img src={value} alt="" className="absolute inset-0 w-full h-full object-cover" />
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button type="button" onClick={() => ref.current.click()} className="h-10 px-4 rounded-full bg-black/60 text-white text-sm font-semibold backdrop-blur flex items-center gap-1.5">
              <Icon name="camera" size={16} /> Change
            </button>
            <button type="button" onClick={async () => { if (await confirm({ title: 'Remove this photo?', action: 'Remove' })) onChange('') }} aria-label="Remove photo" className="w-10 h-10 rounded-full bg-black/60 text-white grid place-items-center backdrop-blur">
              <Icon name="trash" size={16} />
            </button>
          </div>
        </>
      ) : (
        <button type="button" onClick={() => ref.current.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-muted border-2 border-dashed border-line rounded-[24px]">
          <span className="w-14 h-14 rounded-full bg-lavender text-tile-fg grid place-items-center"><Icon name={busy ? 'refresh' : 'camera'} size={26} /></span>
          <span className="font-semibold text-fg">{busy ? 'Processing…' : label}</span>
          {hint && <span className="text-xs px-6 text-center">{hint}</span>}
        </button>
      )}
      <input ref={ref} type="file" accept="image/*" className="hidden" onChange={pick} />
    </div>
  )
}

/* Tap to view an image full-screen */
export function ZoomImg({ src, className = '', alt = '' }) {
  const [open, setOpen] = useState(false)
  if (!src) return null
  return (
    <>
      <img src={src} alt={alt} onClick={() => setOpen(true)} className={`cursor-zoom-in object-cover ${className}`} />
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)}
            className="fixed inset-0 z-[90] bg-black/90 grid place-items-center p-4 cursor-zoom-out">
            <motion.img initial={{ scale: 0.9 }} animate={{ scale: 1 }} src={src} alt={alt} className="max-w-full max-h-full rounded-2xl" />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

/* Product image, or a coloured tile when there is no photo yet */
/* Illustrated brownie (used until a real photo is uploaded) */
const ART = {
  p1: { base: '#4a2a1a', top: '#2e170d', bits: '#6b3b22' },
  p2: { base: '#553220', top: '#33190e', bits: '#d9b382', nut: true },
  p3: { base: '#4a2a1a', top: '#7a4a2a', bits: '#c98b4e', swirl: true },
  p4: { base: '#8e2232', top: '#6e1525', bits: '#f4e6d8', swirl: true },
  p5: { base: '#d6a65f', top: '#c48c41', bits: '#f6e3c0' },
  p6: { base: '#4a2a1a', top: '#2e170d', bits: '#d9b382', box: true },
}
const BG = { lavender: '#f3dcc4', lime: '#e3ecd6', salmon: '#f8d9cf' }
export function BrownieArt({ id, tone }) {
  const a = ART[id] || ART.p1
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className="w-full h-full block" aria-hidden="true">
      <rect width="200" height="200" fill={BG[tone] || BG.lavender} />
      <circle cx="160" cy="36" r="60" fill="#fff" opacity=".35" />
      <ellipse cx="100" cy="158" rx="70" ry="12" fill="#000" opacity=".10" />
      {a.box && <rect x="34" y="88" width="132" height="66" rx="10" fill="#fff" stroke="#e7d6c4" strokeWidth="3" />}
      <g transform={a.box ? 'translate(0,-14) scale(1)' : ''}>
        <path d="M46 92 L100 70 L154 92 L154 132 L100 154 L46 132 Z" fill={a.base} />
        <path d="M46 92 L100 70 L154 92 L100 114 Z" fill={a.top} />
        <path d="M100 114 L154 92 L154 132 L100 154 Z" fill="#000" opacity=".14" />
        {a.swirl && <path d="M62 92 C78 82 92 100 108 88 S136 92 142 92" stroke={a.bits} strokeWidth="5" fill="none" strokeLinecap="round" />}
        {[[70, 90], [92, 82], [112, 96], [128, 88], [100, 102], [82, 98]].map(([x, y], i) =>
          a.nut ? <ellipse key={i} cx={x} cy={y} rx="6" ry="4" fill={a.bits} /> : <rect key={i} x={x} y={y} width="5" height="5" rx="1.5" fill={a.bits} opacity=".9" />)}
        <path d="M54 96 L100 116 L100 150" stroke="#fff" strokeOpacity=".08" strokeWidth="2" fill="none" />
      </g>
    </svg>
  )
}
export function ProductImg({ p, className = '' }) {
  if (p.photo) return <img src={p.photo} alt="" className={`object-cover ${className}`} />
  return <div className={`overflow-hidden ${className}`}><BrownieArt id={p.id} tone={p.tone} /></div>
}

/* Compact action button used on order cards */
export function ActionBtn({ tone = 'lavender', icon, children, className = '', ...p }) {
  const t = { lavender: 'bg-primary text-on-primary', lime: 'bg-primary text-on-primary', salmon: 'bg-salmon text-tile-fg', ghost: 'bg-surface-2 text-fg', outline: 'ring-[1.5px] ring-line text-fg' }
  return (
    <motion.button type="button" whileTap={{ scale: 0.96 }} transition={spring}
      className={`h-11 flex-1 rounded-full px-4 font-semibold flex items-center justify-center gap-2 text-[14px] ${t[tone]} ${className}`} {...p}>
      {icon && <Icon name={icon} size={17} stroke={2.2} />}{children}
    </motion.button>
  )
}

export function RolePill({ role }) {
  const r = { superadmin: ['Super Admin', 'salmon'], admin: ['Admin', 'lavender'], chef: ['Chef', 'lime'], delivery: ['Delivery', 'lavender'], user: ['Bakery Owner', 'lime'] }[role] || [role, 'muted']
  return <Pill tone={r[1]}>{r[0]}</Pill>
}
