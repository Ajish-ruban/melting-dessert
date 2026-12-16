import { motion } from 'framer-motion'
import { Icon, ThemeToggle, haptic, itemVariants, listVariants } from '../components/ui.jsx'
import { ROLES, useStore } from '../data/store.jsx'

const order = ['superadmin', 'admin', 'chef', 'delivery', 'user']

export default function Login() {
  const { users, bakeries, login } = useStore()
  return (
    <div className="min-h-dvh md:grid md:grid-cols-2 md:gap-8 md:items-center md:max-w-5xl md:mx-auto md:p-8">
      {/* Splash */}
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        className="hero-grain relative overflow-hidden bg-cocoa text-[#fbf4ec] rounded-b-[36px] md:rounded-[36px] px-6 pt-[calc(env(safe-area-inset-top)+20px)] pb-8 md:min-h-[600px] md:flex md:flex-col">
        <div className="flex items-center justify-between">
          <p className="text-[22px] font-extrabold tracking-tight">Melting<span className="text-[#ebbd8f]">.</span></p>
          <ThemeToggle />
        </div>
        <h1 className="mt-8 text-[42px] md:text-[54px] leading-[1.02] font-extrabold tracking-tight">
          Good bakes,<br /><span className="text-[#ebbd8f]">delivered</span><br />on time.
        </h1>
        <p className="mt-4 text-[15px] opacity-70 max-w-xs">Orders, kitchen, delivery and payments for your brownie business — in one place.</p>
        <motion.div initial={{ y: 30, rotate: -8, opacity: 0 }} animate={{ y: 0, rotate: -6, opacity: 1 }} transition={{ delay: 0.15, type: 'spring', stiffness: 120 }}
          className="absolute -right-10 -bottom-8 w-56 h-56 md:w-80 md:h-80 rounded-[48px] overflow-hidden opacity-95 shadow-2xl">
          <img src={`${import.meta.env.BASE_URL}images/login-hero.jpg`} alt="" className="w-full h-full object-cover" />
        </motion.div>
        <div className="h-24 md:flex-1" />
      </motion.div>

      {/* Accounts */}
      <div className="px-4 pt-6 pb-10 md:p-0">
        <p className="text-[20px] font-bold px-1">Sign in as</p>
        <p className="text-[13px] text-muted px-1 mt-1">Demo accounts. Open a second tab as another role to watch live notifications.</p>
        <motion.div variants={listVariants} initial="hidden" animate="show" className="mt-5 space-y-2">
          {order.flatMap((role) => users.filter((u) => u.role === role)).map((u) => (
            <motion.button key={u.id} variants={itemVariants} whileTap={{ scale: 0.98 }} onClick={() => { haptic(); login(u.id) }}
              className="w-full flex items-center gap-3 p-3 rounded-[20px] bg-surface ring-1 ring-line shadow-card text-left">
              <span className="w-11 h-11 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold text-lg">{u.name[0]}</span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold">{u.name}</p>
                <p className="text-[13px] text-muted truncate">{ROLES[u.role].label}{u.bakeryId ? ` · ${bakeries.find((b) => b.id === u.bakeryId)?.name}` : ''}</p>
              </div>
              <span className="w-9 h-9 rounded-full bg-surface-2 grid place-items-center"><Icon name={ROLES[u.role].icon} size={17} /></span>
            </motion.button>
          ))}
        </motion.div>
      </div>
    </div>
  )
}
