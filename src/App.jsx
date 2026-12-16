import { NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, LayoutGroup, MotionConfig, motion } from 'framer-motion'
import Dashboard from './pages/Dashboard.jsx'
import Bakeries from './pages/Bakeries.jsx'
import BakeryDetail from './pages/BakeryDetail.jsx'
import BakeryForm from './pages/BakeryForm.jsx'
import Orders from './pages/Orders.jsx'
import OrderDetail from './pages/OrderDetail.jsx'
import AddEntry from './pages/AddEntry.jsx'
import Reports from './pages/Reports.jsx'
import Login from './pages/Login.jsx'
import Notifications from './pages/Notifications.jsx'
import Menu from './pages/Menu.jsx'
import MyOrders from './pages/MyOrders.jsx'
import Account from './pages/Account.jsx'
import Kitchen from './pages/Kitchen.jsx'
import Runs from './pages/Runs.jsx'
import Payments from './pages/Payments.jsx'
import Stock from './pages/Stock.jsx'
import Expenses from './pages/Expenses.jsx'
import More from './pages/More.jsx'
import Team from './pages/Team.jsx'
import { Icon, LiquidBackground, RolePill, ThemeProvider, ThemeToggle, ToastProvider, haptic, spring } from './components/ui.jsx'
import { LiveNotifier } from './components/live.jsx'
import { STAFF, isStaff, useStore } from './data/store.jsx'

const S = STAFF
const ALL = [...STAFF, 'chef', 'delivery', 'user']

function useTabs() {
  const { me, stats, orders } = useStore()
  if (!me) return []
  const c = stats.counts
  switch (me.role) {
    case 'chef':
      return [
        { to: '/', icon: 'chef', label: 'Kitchen', badge: c.accepted + c.preparing },
        { to: '/stock', icon: 'layers', label: 'Stock', badge: stats.lowStock.length },
        { to: '/menu', icon: 'menu', label: 'Menu' },
        { to: '/more', icon: 'grid', label: 'More' },
      ]
    case 'delivery':
      return [
        { to: '/', icon: 'truck', label: 'Deliveries', badge: orders.filter((o) => o.deliveryId === me.id && ['ready', 'out'].includes(o.status)).length },
        { to: '/notifications', icon: 'bell', label: 'Alerts' },
        { to: '/more', icon: 'grid', label: 'More' },
      ]
    case 'user':
      return [
        { to: '/', icon: 'menu', label: 'Menu' },
        { to: '/my-orders', icon: 'clipboard', label: 'Orders', badge: orders.filter((o) => o.bakeryId === me.bakeryId && !['delivered', 'cancelled'].includes(o.status)).length },
        { to: '/notifications', icon: 'bell', label: 'Alerts' },
        { to: '/account', icon: 'user', label: 'Account' },
      ]
    default:
      return [
        { to: '/', icon: 'home', label: 'Home' },
        { to: '/orders', icon: 'clipboard', label: 'Orders', badge: c.placed },
        { to: '/bakeries', icon: 'store', label: 'Bakeries' },
        { to: '/payments', icon: 'wallet', label: 'Money', badge: stats.unverified.length },
        { to: '/more', icon: 'grid', label: 'More' },
      ]
  }
}

// Focus mode: hide the tab bar on forms so the save button owns the bottom edge.
const isFocusRoute = (p) => p === '/add' || p === '/login' || p.endsWith('/new') || p.endsWith('/edit')

function TabBar() {
  const { pathname } = useLocation()
  const { me } = useStore()
  const nav = useNavigate()
  const tabs = useTabs()
  const active = (to) => (to === '/' ? pathname === '/' : pathname.startsWith(to))
  const fab = isStaff(me)
  const items = fab ? [...tabs.slice(0, 2), { fab: true }, ...tabs.slice(2)] : tabs

  return (
    <motion.nav initial={{ y: 120 }} animate={{ y: 0 }} exit={{ y: 120 }} transition={spring}
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 max-w-md md:max-w-xl mx-auto px-4 pb-[calc(env(safe-area-inset-bottom)+12px)] pointer-events-none">
      <LayoutGroup id="tabs">
        <div className="pointer-events-auto flex items-center justify-between gap-1 bg-nav rounded-full p-1.5 shadow-[0_16px_40px_-14px_rgb(60_35_20/0.35)] ring-1 ring-line">
          {items.map((t, i) => {
            if (t.fab) return (
              <motion.button key="fab" whileTap={{ scale: 0.9 }} onClick={() => { haptic(); nav('/add') }} aria-label="New entry"
                className="w-12 h-12 -my-4 rounded-full bg-primary text-on-primary grid place-items-center shadow-[0_10px_24px_-8px_rgb(58_35_24/0.7)] ring-4 ring-bg shrink-0">
                <Icon name="plus" size={22} stroke={2.4} />
              </motion.button>
            )
            const on = active(t.to)
            return (
              <NavLink key={t.to} to={t.to} onClick={() => haptic()} aria-label={t.label}
                className={`relative h-12 flex items-center justify-center rounded-full ${on ? 'px-4' : 'flex-1 max-w-16'}`}>
                {on && <motion.span layoutId="tab-pill" transition={spring} className="absolute inset-0 bg-primary rounded-full" />}
                <span className={`relative flex items-center gap-2 ${on ? 'text-on-primary' : 'text-muted'}`}>
                  <span className="relative">
                    <Icon name={t.icon} size={21} stroke={on ? 2.1 : 1.8} />
                    {t.badge > 0 && !on && <span className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-[#e0553a] ring-2 ring-nav" />}
                  </span>
                  {on && <motion.span initial={{ opacity: 0, x: -4 }} animate={{ opacity: 1, x: 0 }} className="text-[14px] font-semibold whitespace-nowrap">{t.label}</motion.span>}
                </span>
              </NavLink>
            )
          })}
        </div>
      </LayoutGroup>
    </motion.nav>
  )
}

/* Desktop / large-tablet navigation */
function Sidebar() {
  const { pathname } = useLocation()
  const { me, unread, stats } = useStore()
  const tabs = useTabs().filter((t) => t.to !== '/more')
  const extra = isStaff(me)
    ? [
        { to: '/menu', icon: 'menu', label: 'Menu' },
        { to: '/stock', icon: 'layers', label: 'Stock', badge: stats.lowStock.length },
        { to: '/expenses', icon: 'receipt', label: 'Expenses' },
        { to: '/reports', icon: 'chart', label: 'Reports' },
        ...(me.role === 'superadmin' ? [{ to: '/team', icon: 'users', label: 'Team' }] : []),
      ]
    : []
  const links = [...tabs, ...extra]
  if (!links.some((l) => l.to === '/notifications')) links.push({ to: '/notifications', icon: 'bell', label: 'Notifications', badge: unread })
  if (me.role !== 'user') links.push({ to: '/more', icon: 'grid', label: 'Settings' })
  const active = (to) => (to === '/' ? pathname === '/' : pathname.startsWith(to))

  return (
    <aside className="hidden lg:flex fixed inset-y-0 left-0 z-40 w-72 p-4">
      <div className="flex-1 flex flex-col bg-nav rounded-[28px] shadow-card ring-1 ring-line p-4">
        <div className="flex items-center gap-3 px-2 py-3">
          <span className="w-11 h-11 rounded-2xl bg-primary text-on-primary grid place-items-center"><Icon name="box" size={22} /></span>
          <div>
            <p className="font-bold text-lg leading-tight">Melting Dessert</p>
            <p className="text-xs text-muted">Brownie operations</p>
          </div>
        </div>
        <LayoutGroup id="side">
          <nav className="mt-4 flex-1 space-y-1 overflow-y-auto no-scrollbar">
            {links.map((t) => {
              const on = active(t.to)
              return (
                <NavLink key={t.to} to={t.to} className="relative flex items-center gap-3 h-12 px-4 rounded-2xl font-medium">
                  {on && <motion.span layoutId="side-pill" transition={spring} className="absolute inset-0 bg-primary rounded-2xl" />}
                  <span className={`relative flex items-center gap-3 flex-1 ${on ? 'text-on-primary' : 'text-muted'}`}>
                    <Icon name={t.icon} size={21} stroke={on ? 2 : 1.7} />{t.label}
                  </span>
                  {t.badge > 0 && <span className="relative min-w-[22px] h-[22px] px-1.5 rounded-full bg-salmon text-tile-fg text-xs font-bold grid place-items-center">{t.badge}</span>}
                </NavLink>
              )
            })}
          </nav>
        </LayoutGroup>
        <div className="flex items-center gap-3 p-2 pt-4 border-t border-line">
          <span className="w-10 h-10 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold">{me.name[0]}</span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold truncate">{me.name}</p>
            <RolePill role={me.role} />
          </div>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  )
}

function Need({ roles = ALL, children }) {
  const { me } = useStore()
  if (!me) return <Navigate to="/login" replace />
  if (!roles.includes(me.role)) return <Navigate to="/" replace />
  return children
}

function Home() {
  const { me } = useStore()
  if (!me) return <Navigate to="/login" replace />
  if (me.role === 'chef') return <Kitchen />
  if (me.role === 'delivery') return <Runs />
  if (me.role === 'user') return <Menu />
  return <Dashboard />
}

export default function App() {
  const location = useLocation()
  const { me } = useStore()
  const focus = isFocusRoute(location.pathname) || !me

  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <ToastProvider>
          <LiquidBackground />
          {me && <LiveNotifier />}
          {me && !focus && <Sidebar />}
          <div className={`min-h-dvh relative z-10 ${me && !focus ? 'lg:pl-72' : ''}`}>
          <div className="max-w-md md:max-w-3xl lg:max-w-6xl mx-auto md:px-4 lg:px-6">
            <main className={focus ? 'pb-8' : 'pb-36 lg:pb-10'}>
              <AnimatePresence mode="wait" initial={false} onExitComplete={() => window.scrollTo({ top: 0 })}>
                <Routes location={location} key={location.pathname}>
                  <Route path="/login" element={me ? <Navigate to="/" replace /> : <Login />} />
                  <Route path="/" element={<Home />} />
                  <Route path="/notifications" element={<Need><Notifications /></Need>} />
                  <Route path="/more" element={<Need roles={[...S, 'chef', 'delivery']}><More /></Need>} />
                  <Route path="/menu" element={<Need><Menu /></Need>} />
                  <Route path="/orders/:id" element={<Need><OrderDetail /></Need>} />
                  <Route path="/my-orders" element={<Need roles={['user']}><MyOrders /></Need>} />
                  <Route path="/account" element={<Need roles={['user']}><Account /></Need>} />
                  <Route path="/stock" element={<Need roles={[...S, 'chef']}><Stock /></Need>} />
                  <Route path="/bakeries" element={<Need roles={S}><Bakeries /></Need>} />
                  <Route path="/bakeries/new" element={<Need roles={S}><BakeryForm /></Need>} />
                  <Route path="/bakeries/:id" element={<Need roles={S}><BakeryDetail /></Need>} />
                  <Route path="/bakeries/:id/edit" element={<Need roles={S}><BakeryForm /></Need>} />
                  <Route path="/orders" element={<Need roles={S}><Orders /></Need>} />
                  <Route path="/add" element={<Need roles={S}><AddEntry /></Need>} />
                  <Route path="/reports" element={<Need roles={S}><Reports /></Need>} />
                  <Route path="/payments" element={<Need roles={S}><Payments /></Need>} />
                  <Route path="/expenses" element={<Need roles={S}><Expenses /></Need>} />
                  <Route path="/team" element={<Need roles={['superadmin']}><Team /></Need>} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AnimatePresence>
            </main>
          </div>
          </div>
          <AnimatePresence>{!focus && <TabBar key="tabbar" />}</AnimatePresence>
        </ToastProvider>
      </MotionConfig>
    </ThemeProvider>
  )
}
