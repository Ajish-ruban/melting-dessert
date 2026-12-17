import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Card, Icon, Page, RolePill, ThemeToggle, itemVariants, listVariants, useToast } from '../components/ui.jsx'
import { isStaff, today, useStore } from '../data/store.jsx'

export default function More() {
  const { me, bakeries, logout, resetDemo, stats, leads = [] } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const staff = isStaff(me)
  const bakery = bakeries.find((b) => b.id === me.bakeryId)
  const t = today()
  const due = leads.filter((l) => l.status === 'ready' || (l.status === 'waiting' && l.followUp && l.followUp <= t)).length
  const leadNote = due ? `${due} to act on` : ''

  const links = [
    staff && { to: '/leads', icon: 'store', label: 'New bakery leads', note: leadNote, hi: true },
    staff && { to: '/menu', icon: 'menu', label: 'Menu & products' },
    staff && { to: '/stock', icon: 'layers', label: 'Stock', note: stats.lowStock.length ? `${stats.lowStock.length} low` : '' },
    staff && { to: '/expenses', icon: 'receipt', label: 'Expenses' },
    staff && { to: '/reports', icon: 'chart', label: 'Reports' },
    me.role === 'superadmin' && { to: '/team', icon: 'users', label: 'Team & roles' },
    me.role === 'chef' && { to: '/notifications', icon: 'bell', label: 'Notifications' },
  ].filter(Boolean)

  return (
    <Page narrow title="More">
      <Card className="p-4 flex items-center gap-3">
        <span className="w-14 h-14 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold text-2xl">{me.name[0]}</span>
        <div className="flex-1 min-w-0">
          <p className="text-lg font-semibold">{me.name}</p>
          <p className="text-sm text-muted truncate">{bakery ? bakery.name : me.phone}</p>
        </div>
        <RolePill role={me.role} />
      </Card>

      {links.length > 0 && (
        <Card className="p-1.5 mt-4">
          <motion.ul variants={listVariants} initial="hidden" animate="show">
            {links.map((l) => (
              <motion.li key={l.to} variants={itemVariants}>
                <button onClick={() => nav(l.to)} className={`w-full flex items-center gap-3 p-3 rounded-2xl active:bg-surface-2 ${l.hi ? 'bg-lime/40 ring-1 ring-[#a9cc90] mb-1' : ''}`}>
                  <span className={`w-10 h-10 rounded-full grid place-items-center ${l.hi ? 'bg-lime text-tile-fg' : 'bg-surface-2'}`}><Icon name={l.icon} size={20} /></span>
                  <span className="flex-1 text-left font-medium">{l.label}</span>
                  {l.note && <span className="text-sm text-neg font-semibold">{l.note}</span>}
                  <Icon name="chevron" size={18} className="text-muted" />
                </button>
              </motion.li>
            ))}
          </motion.ul>
        </Card>
      )}

      <Card className="p-3 mt-4 flex items-center gap-3">
        <span className="flex-1 font-medium pl-2">Appearance</span>
        <ThemeToggle />
      </Card>

      <Card className="p-1.5 mt-4">
        <button onClick={() => { logout(); nav('/login') }} className="w-full flex items-center gap-3 p-3 rounded-2xl active:bg-surface-2">
          <span className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="logout" size={20} /></span>
          <span className="flex-1 text-left font-medium">Switch user</span>
        </button>
        {me.role === 'superadmin' && (
          <button onClick={() => { resetDemo(); toast('Demo data reset') }} className="w-full flex items-center gap-3 p-3 rounded-2xl active:bg-surface-2 text-neg">
            <span className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="refresh" size={20} /></span>
            <span className="flex-1 text-left font-medium">Reset demo data</span>
          </button>
        )}
      </Card>
    </Page>
  )
}
