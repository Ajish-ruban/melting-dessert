import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button, Card, Chip, Field, Icon, IconButton, Page, PhotoInput, Section, Sheet, Tile, ZoomImg, inputCls, listVariants, useToast } from '../components/ui.jsx'
import { EXPENSE_CATS, dAmt, fmtDate, inr, isoLocal, today, useStore } from '../data/store.jsx'

function range(k) {
  const t = new Date()
  if (k === 'month') return [isoLocal(new Date(t.getFullYear(), t.getMonth(), 1)), today()]
  if (k === 'last') return [isoLocal(new Date(t.getFullYear(), t.getMonth() - 1, 1)), isoLocal(new Date(t.getFullYear(), t.getMonth(), 0))]
  return ['0000', '9999']
}

export default function Expenses() {
  const { expenses, deliveries, users, addExpense, deleteExpense } = useStore()
  const toast = useToast()
  const [period, setPeriod] = useState('month')
  const [form, setForm] = useState(null)
  const [from, to] = range(period)
  const inR = (d) => d >= from && d <= to
  const list = expenses.filter((e) => inR(e.date)).sort((a, b) => b.date.localeCompare(a.date))
  const spent = list.reduce((a, e) => a + e.amount, 0)
  const sales = deliveries.filter((d) => inR(d.date)).reduce((a, d) => a + dAmt(d), 0)
  const byCat = EXPENSE_CATS.map((c) => ({ c, v: list.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter((x) => x.v).sort((a, b) => b.v - a.v)
  const max = Math.max(1, ...byCat.map((x) => x.v))

  const save = () => {
    addExpense({ ...form, amount: Number(form.amount) })
    toast(`${inr(form.amount)} expense added`)
    setForm(null)
  }

  return (
    <Page title="Expenses" back action={<IconButton variant="lavender" label="Add expense" onClick={() => setForm({ amount: '', category: 'Ingredients', date: today(), note: '', receipt: '' })}><Icon name="plus" size={22} stroke={2.2} /></IconButton>}>
      <div className="flex gap-2.5">
        {[['month', 'This month'], ['last', 'Last month'], ['all', 'All time']].map(([k, l]) => <Chip key={k} active={period === k} onClick={() => setPeriod(k)}>{l}</Chip>)}
      </div>

      <motion.div key={period} variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-4">
        <Tile tone="salmon" icon="receipt" label="Spent" value={spent} format={inr} />
        <Tile tone="lavender" icon="chart" label="Sales" value={sales} format={inr} />
        <div className="col-span-2 md:col-span-1"><Tile tone="lime" icon="rupee" label={sales - spent >= 0 ? 'Profit' : 'Loss'} value={Math.abs(sales - spent)} format={inr} /></div>
      </motion.div>

      {byCat.length > 0 && (
        <Section title="By category">
          <Card className="p-4 space-y-3">
            {byCat.map((x) => (
              <div key={x.c}>
                <div className="flex justify-between text-sm mb-1"><span className="font-medium">{x.c}</span><span className="tabular-nums">{inr(x.v)}</span></div>
                <motion.div className="h-2 rounded-full bg-salmon" initial={{ width: 0 }} animate={{ width: `${(x.v / max) * 100}%` }} transition={{ duration: 0.7 }} />
              </div>
            ))}
          </Card>
        </Section>
      )}

      <Section title="Entries">
        <Card className="p-1.5">
          {list.length === 0 && <p className="text-center text-muted py-8">No expenses in this period</p>}
          {list.map((e) => (
            <div key={e.id} className="flex items-center gap-3 p-3">
              {e.receipt ? <ZoomImg src={e.receipt} className="w-10 h-10 rounded-xl" /> : <span className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="receipt" size={18} /></span>}
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{e.category}{e.note && ` · ${e.note}`}</p>
                <p className="text-sm text-muted">{fmtDate(e.date)} · {users.find((u) => u.id === e.by)?.name || '—'}</p>
              </div>
              <span className="font-semibold tabular-nums">{inr(e.amount)}</span>
              <button onClick={() => { deleteExpense(e.id); toast('Expense removed') }} aria-label="Delete expense" className="w-9 h-9 rounded-full grid place-items-center text-muted"><Icon name="trash" size={16} /></button>
            </div>
          ))}
        </Card>
      </Section>

      <Sheet open={!!form} onClose={() => setForm(null)} title="New expense">
        {form && (
          <div className="space-y-5">
            <div className="relative bg-surface rounded-[24px] shadow-card ring-1 ring-line">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted">₹</span>
              <input autoFocus type="number" inputMode="numeric" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="0" aria-label="Amount" className="w-full h-16 bg-transparent pl-11 pr-4 text-3xl font-bold outline-none" />
            </div>
            <Field label="Category">
              <div className="flex gap-2 flex-wrap">{EXPENSE_CATS.map((c) => <Chip key={c} active={form.category === c} onClick={() => setForm({ ...form, category: c })}>{c}</Chip>)}</div>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
              <Field label="Note"><input className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Details" /></Field>
            </div>
            <Field label="Bill / receipt"><PhotoInput value={form.receipt} onChange={(v) => setForm({ ...form, receipt: v })} label="Upload bill photo" /></Field>
            <Button className="w-full" variant="salmon" disabled={!(Number(form.amount) > 0)} onClick={save}>Save expense</Button>
          </div>
        )}
      </Sheet>
    </Page>
  )
}
