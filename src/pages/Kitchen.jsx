import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AnimatedNumber, Card, Empty, Hero, Icon, Page, Section, haptic, spring } from '../components/ui.jsx'
import { OrderActions, OrderCard } from '../components/orders.jsx'
import { useStore } from '../data/store.jsx'

const lanes = {
  todo: { label: 'To bake', statuses: ['placed', 'accepted'], cls: 'bg-salmon text-tile-fg' },
  baking: { label: 'Baking', statuses: ['preparing'], cls: 'bg-lavender text-tile-fg' },
  ready: { label: 'Ready', statuses: ['ready'], cls: 'bg-lime text-tile-fg' },
}

export default function Kitchen() {
  const { orders, me, stats } = useStore()
  const nav = useNavigate()
  const [lane, setLane] = useState('todo')
  const inLane = (k) => orders.filter((o) => lanes[k].statuses.includes(o.status)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  // What to bake: totals per product across accepted + baking orders
  const bake = {}
  orders.filter((o) => ['accepted', 'preparing'].includes(o.status)).forEach((o) => o.items.forEach((i) => (bake[i.name] = (bake[i.name] || 0) + i.qty)))

  return (
    <Page greet>
      <Hero className="mb-4" label="Pieces to bake" value={Object.values(bake).reduce((a, n) => a + n, 0)}
        sub={`${Object.keys(bake).length} products across ${inLane('todo').length + inLane('baking').length} orders`} />
      <div className="grid grid-cols-3 gap-3 md:max-w-xl">
        {Object.entries(lanes).map(([k, l]) => (
          <motion.button key={k} whileTap={{ scale: 0.95 }} onClick={() => { haptic(); setLane(k) }}
            className={`rounded-[22px] py-3.5 text-center ${l.cls} ${lane === k ? 'ring-2 ring-primary ring-offset-2 ring-offset-bg' : 'opacity-90'}`}>
            <p className="text-[15px] font-medium">{l.label}</p>
            <p className="text-[28px] font-bold leading-tight"><AnimatedNumber value={inLane(k).length} /></p>
          </motion.button>
        ))}
      </div>

      {stats.lowStock.length > 0 && (
        <Card onClick={() => nav('/stock')} className="mt-4 p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-salmon text-tile-fg grid place-items-center"><Icon name="alert" size={20} /></span>
          <p className="flex-1 text-sm"><span className="font-semibold">Low stock:</span> {stats.lowStock.map((i) => i.name).join(', ')}</p>
          <Icon name="chevron" size={18} className="text-muted" />
        </Card>
      )}

      {Object.keys(bake).length > 0 && (
        <Section title="Bake list">
          <Card className="p-4 space-y-2">
            {Object.entries(bake).map(([name, qty]) => (
              <div key={name} className="flex justify-between"><span>{name}</span><span className="font-bold tabular-nums">{qty} pcs</span></div>
            ))}
          </Card>
        </Section>
      )}

      <Section title={lanes[lane].label}>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start">
          <AnimatePresence mode="popLayout" initial={false}>
            {inLane(lane).map((o, i) => (
              <motion.div key={o.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.03 } }} exit={{ opacity: 0, x: 80 }}>
                <OrderCard o={o}><OrderActions o={o} /></OrderCard>
              </motion.div>
            ))}
          </AnimatePresence>
          {inLane(lane).length === 0 && <Empty icon="chef" title="All clear" />}
        </div>
      </Section>
    </Page>
  )
}
