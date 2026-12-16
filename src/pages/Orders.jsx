import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AnimatedNumber, Button, Chip, Empty, Icon, Page, haptic, spring } from '../components/ui.jsx'
import { OrderActions, OrderCard } from '../components/orders.jsx'
import { isActive, useStore } from '../data/store.jsx'

const filters = {
  active: { label: 'Active', test: isActive },
  placed: { label: 'New', test: (o) => o.status === 'placed' },
  kitchen: { label: 'Kitchen', test: (o) => ['accepted', 'preparing'].includes(o.status) },
  road: { label: 'On the way', test: (o) => ['ready', 'out'].includes(o.status) },
  delivered: { label: 'Delivered', test: (o) => o.status === 'delivered' },
  all: { label: 'All', test: () => true },
}

export default function Orders() {
  const { orders } = useStore()
  const nav = useNavigate()
  const [tab, setTab] = useState('active')
  const list = orders.filter(filters[tab].test).sort((a, b) => (isActive(a) === isActive(b) ? a.dueDate.localeCompare(b.dueDate) : isActive(a) ? -1 : 1))
  const n = (k) => orders.filter(filters[k].test).length

  const tiles = [
    { key: 'placed', label: 'New', cls: 'bg-salmon text-tile-fg' },
    { key: 'kitchen', label: 'Kitchen', cls: 'bg-lavender text-tile-fg' },
    { key: 'road', label: 'On road', cls: 'bg-lime text-tile-fg' },
  ]

  return (
    <Page title="Orders">
      <div className="grid grid-cols-3 gap-3 md:max-w-xl">
        {tiles.map((t) => (
          <motion.button key={t.key} whileTap={{ scale: 0.95 }} onClick={() => { haptic(); setTab(t.key) }}
            className={`rounded-[22px] py-3.5 text-center ${t.cls} ${tab === t.key ? 'ring-2 ring-primary ring-offset-2 ring-offset-bg' : 'opacity-90'}`}>
            <p className="text-[15px] font-medium">{t.label}</p>
            <p className="text-[28px] font-bold leading-tight"><AnimatedNumber value={n(t.key)} /></p>
          </motion.button>
        ))}
      </div>

      <div className="-mx-4 px-4 flex gap-2.5 overflow-x-auto no-scrollbar mt-4 pb-1">
        {Object.entries(filters).map(([k, f]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{f.label} · {n(k)}</Chip>)}
      </div>

      <Button className="w-full mt-4" onClick={() => nav('/add?type=order')}><Icon name="plus" size={22} stroke={2} /> Add order</Button>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start mt-5">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((o, i) => (
            <motion.div key={o.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.03 } }} exit={{ opacity: 0, x: 80 }}>
              <OrderCard o={o}><OrderActions o={o} /></OrderCard>
            </motion.div>
          ))}
        </AnimatePresence>
        {list.length === 0 && <Empty icon="check" title="Nothing here" />}
      </div>
    </Page>
  )
}
