import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Card, Chip, Empty, Icon, IconButton, Page, Pill, StoreIcon, inputCls, spring } from '../components/ui.jsx'
import { inr, useStore } from '../data/store.jsx'

const filters = [
  { value: 'all', label: 'All' },
  { value: 'due', label: 'Due' },
  { value: 'active', label: 'Active orders' },
  { value: 'paid', label: 'Paid' },
]

export default function Bakeries() {
  const { bakeries, stats } = useStore()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')

  const list = bakeries
    .map((b) => ({ ...b, ...stats.perBakery[b.id] }))
    .filter((b) => (b.name + b.area + b.owner).toLowerCase().includes(q.toLowerCase()))
    .filter((b) => (filter === 'due' ? b.balance > 0 : filter === 'active' ? b.pending > 0 : filter === 'paid' ? b.balance <= 0 : true))
    .sort((a, b) => b.balance - a.balance)

  return (
    <Page title="Bakeries" action={<IconButton label="Add bakery" onClick={() => nav('/bakeries/new')}><Icon name="plus" size={22} stroke={2} /></IconButton>}>
      <div className="relative md:max-w-xl">
        <Icon name="search" size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} pl-13 rounded-full`} placeholder="Search bakeries..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      <div className="-mx-4 px-4 flex gap-2.5 overflow-x-auto no-scrollbar mt-4 pb-1">
        {filters.map((f) => <Chip key={f.value} active={filter === f.value} onClick={() => setFilter(f.value)}>{f.label}</Chip>)}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((b, i) => {
            const due = b.balance > 0
            return (
              <motion.div key={b.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.04 } }} exit={{ opacity: 0, scale: 0.96 }}>
                <Card onClick={() => nav(`/bakeries/${b.id}`)} className="p-4">
                  <div className="flex items-start gap-3">
                    <StoreIcon size={46} src={b.photo} />
                    <div className="flex-1 min-w-0">
                      <p className="text-lg font-semibold truncate">{b.name}</p>
                      <p className="text-[15px] text-muted">{b.qty} Brownies · {inr(b.given)}</p>
                    </div>
                    <Pill tone={due ? 'salmon' : 'lime'}>{due ? 'Due' : 'Paid'}</Pill>
                  </div>
                  <div className="flex items-center justify-between mt-3 pl-[58px]">
                    <span className="text-sm text-muted">Outstanding{b.pending > 0 && ` · ${b.pending} order pending`}</span>
                    <span className={`text-xl font-bold tabular-nums ${due ? 'text-neg' : 'text-pos'}`}>{inr(Math.max(0, b.balance))}</span>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </AnimatePresence>
        {list.length === 0 && <Empty icon="search" title="No bakeries found" text="Try a different search or filter" />}
      </div>
    </Page>
  )
}
