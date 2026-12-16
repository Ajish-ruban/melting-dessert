import { useState } from 'react'
import { motion } from 'framer-motion'
import { Card, Chip, Field, Icon, Page, Section, StoreIcon, Tile, inputCls, itemVariants, listVariants } from '../components/ui.jsx'
import { dAmt, inr, isoLocal, today, useStore } from '../data/store.jsx'

function presetRange(key) {
  const t = new Date()
  if (key === 'week') { const s = new Date(t); s.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return [isoLocal(s), today()] }
  if (key === 'month') return [isoLocal(new Date(t.getFullYear(), t.getMonth(), 1)), today()]
  if (key === 'last') return [isoLocal(new Date(t.getFullYear(), t.getMonth() - 1, 1)), isoLocal(new Date(t.getFullYear(), t.getMonth(), 0))]
  return [isoLocal(new Date(t.getFullYear(), 0, 1)), today()]
}
const presets = [{ key: 'week', label: 'This week' }, { key: 'month', label: 'This month' }, { key: 'last', label: 'Last month' }, { key: 'year', label: 'This year' }]

export default function Reports() {
  const { bakeries, deliveries, payments } = useStore()
  const [preset, setPreset] = useState('month')
  const [[from, to], setRange] = useState(presetRange('month'))
  const choose = (k) => { setPreset(k); setRange(presetRange(k)) }
  const inRange = (d) => d >= from && d <= to

  const rows = bakeries
    .map((b) => {
      const ds = deliveries.filter((d) => d.bakeryId === b.id && inRange(d.date))
      return {
        ...b,
        qty: ds.reduce((a, d) => a + d.qty, 0),
        sales: ds.reduce((a, d) => a + dAmt(d), 0),
        paid: payments.filter((p) => p.bakeryId === b.id && p.status === 'verified' && inRange(p.date)).reduce((a, p) => a + p.amount, 0),
      }
    })
    .filter((r) => r.sales || r.paid)
    .sort((a, b) => b.sales - a.sales)
  const tot = rows.reduce((a, r) => ({ qty: a.qty + r.qty, sales: a.sales + r.sales, paid: a.paid + r.paid }), { qty: 0, sales: 0, paid: 0 })
  const max = Math.max(1, ...rows.map((r) => Math.max(r.sales, r.paid)))

  return (
    <Page title="Reports" back>
      <div className="-mx-4 px-4 flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
        {presets.map((p) => <Chip key={p.key} active={preset === p.key} onClick={() => choose(p.key)}>{p.label}</Chip>)}
        <Chip active={preset === 'custom'} onClick={() => setPreset('custom')}>Custom</Chip>
      </div>

      {preset === 'custom' && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="grid grid-cols-2 gap-3 mt-3 overflow-hidden">
          <Field label="From"><input type="date" className={inputCls} value={from} onChange={(e) => setRange([e.target.value, to])} /></Field>
          <Field label="To"><input type="date" className={inputCls} value={to} onChange={(e) => setRange([from, e.target.value])} /></Field>
        </motion.div>
      )}

      <motion.div key={from + to} variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
        <Tile tone="lavender" icon="box" label="Brownies" value={tot.qty} />
        <Tile tone="lime" icon="rupee" label="Received" value={tot.paid} format={inr} />
        <div className="col-span-2 md:col-span-1">
          <Tile tone="salmon" icon="chart" label="Sales" value={tot.sales} format={inr} />
        </div>
      </motion.div>

      <Section
        title="By Bakery"
        action={
          <div className="flex items-center gap-3 text-xs text-muted">
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-lavender" />Sales</span>
            <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-lime" />Paid</span>
          </div>
        }
      >
        <Card className="p-2">
          {rows.length === 0 && <p className="text-center text-muted py-10">No activity in this period</p>}
          <motion.ul key={from + to} variants={listVariants} initial="hidden" animate="show">
            {rows.map((r) => (
              <motion.li key={r.id} variants={itemVariants} className="p-3">
                <div className="flex items-center gap-3">
                  <StoreIcon size={38} src={r.photo} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{r.name}</p>
                    <p className="text-sm text-muted">{r.qty} Brownies</p>
                  </div>
                  <div className="text-right text-sm tabular-nums">
                    <p className="font-semibold">{inr(r.sales)}</p>
                    <p className="text-pos font-medium">{inr(r.paid)}</p>
                  </div>
                </div>
                <div className="mt-2.5 space-y-1.5 pl-[50px]">
                  <motion.div className="h-2 rounded-full bg-lavender" initial={{ width: 0 }} animate={{ width: `${(r.sales / max) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }} />
                  <motion.div className="h-2 rounded-full bg-lime" initial={{ width: 0 }} animate={{ width: `${(r.paid / max) * 100}%` }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1], delay: 0.08 }} />
                </div>
              </motion.li>
            ))}
          </motion.ul>
        </Card>
      </Section>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <button disabled className="h-14 rounded-full bg-surface shadow-card text-muted flex items-center justify-center gap-2"><Icon name="clipboard" size={18} />Export PDF</button>
        <button disabled className="h-14 rounded-full bg-surface shadow-card text-muted flex items-center justify-center gap-2"><Icon name="phone" size={18} />WhatsApp</button>
      </div>
      <p className="text-center text-xs text-muted mt-2">Export and sharing arrive in a later phase</p>
    </Page>
  )
}
