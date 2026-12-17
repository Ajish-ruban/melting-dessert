import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button, Card, Chip, Field, Icon, IconButton, Page, PhotoInput, Section, Sheet, ZoomImg, inputCls, useConfirm, useToast } from '../components/ui.jsx'
import { EXPENSE_CATS, dAmt, fmtDate, inr, isoLocal, today, useStore } from '../data/store.jsx'

function range(k) {
  const t = new Date()
  if (k === 'month') return [isoLocal(new Date(t.getFullYear(), t.getMonth(), 1)), today()]
  if (k === 'last') return [isoLocal(new Date(t.getFullYear(), t.getMonth() - 1, 1)), isoLocal(new Date(t.getFullYear(), t.getMonth(), 0))]
  return ['0000', '9999']
}

/* Month calendar: tap a start day, then an end day */
function RangeCalendar({ value, onChange }) {
  const [a, b] = value
  const init = new Date((a || today()) + 'T00:00')
  const [view, setView] = useState(new Date(init.getFullYear(), init.getMonth(), 1))
  const y = view.getFullYear(), m = view.getMonth()
  const lead = (view.getDay() + 6) % 7 // Monday first
  const days = new Date(y, m + 1, 0).getDate()
  const cells = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => isoLocal(new Date(y, m, i + 1)))]
  const now = today()
  const pick = (d) => {
    if (!a || b) return onChange([d, ''])
    onChange(d < a ? [d, a] : [a, d])
  }
  const shift = (n) => setView(new Date(y, m + n, 1))

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <button type="button" onClick={() => shift(-1)} aria-label="Previous month" className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="back" size={18} /></button>
        <p className="font-bold">{view.toLocaleString('en-IN', { month: 'long', year: 'numeric' })}</p>
        <button type="button" onClick={() => shift(1)} aria-label="Next month" className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center rotate-180"><Icon name="back" size={18} /></button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] font-semibold text-muted mb-1">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="py-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {cells.map((d, i) => {
          if (!d) return <span key={'e' + i} />
          const end = d === a || d === b
          const mid = a && b && d > a && d < b
          const future = d > now
          return (
            <div key={d} className={`relative h-10 grid place-items-center ${mid ? 'bg-primary/12' : ''} ${d === a && b && b !== a ? 'bg-gradient-to-r from-transparent from-50% to-primary/12 to-50%' : ''} ${d === b && a !== b ? 'bg-gradient-to-l from-transparent from-50% to-primary/12 to-50%' : ''}`}>
              <button type="button" disabled={future} onClick={() => pick(d)}
                className={`w-10 h-10 rounded-full text-[14px] tabular-nums transition-colors ${end ? 'bg-primary text-on-primary font-bold' : future ? 'text-muted/40' : 'hover:bg-surface-2'} ${d === now && !end ? 'ring-1 ring-primary font-bold' : ''}`}>
                {Number(d.slice(8))}
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* Smooth (Catmull-Rom → Bézier) path through points */
function smooth(pts) {
  if (pts.length < 2) return ''
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2[0]},${p2[1]}`
  }
  return d
}

/* Running totals of sales vs spent across the period */
function TrendCard({ expenses, deliveries, from, to, period }) {
  const byMonth = period === 'all'
  const key = (d) => (byMonth ? d.slice(0, 7) : d)
  const keys = [...new Set([...expenses.map((e) => key(e.date)), ...deliveries.map((d) => key(d.date))])].sort()
  if (!byMonth) {
    // every day of the range up to today so the curve is continuous
    keys.length = 0
    const end = new Date((to < today() ? to : today()) + 'T00:00')
    for (let d = new Date(from + 'T00:00'); d <= end; d.setDate(d.getDate() + 1)) keys.push(isoLocal(d))
  }
  let s = 0, e = 0
  const rows = keys.map((k) => {
    s += deliveries.filter((d) => key(d.date) === k).reduce((a, d) => a + dAmt(d), 0)
    e += expenses.filter((x) => key(x.date) === k).reduce((a, x) => a + x.amount, 0)
    return { k, s, e }
  })
  const sales = s, spent = e, profit = sales - spent
  const margin = sales ? Math.round((profit / sales) * 100) : 0

  const W = 320, H = 140, P = 6
  const max = Math.max(1, ...rows.map((r) => Math.max(r.s, r.e)))
  const x = (i) => P + (rows.length < 2 ? 0 : (i / (rows.length - 1)) * (W - P * 2))
  const y = (v) => H - P - (v / max) * (H - P * 2)
  const sp = rows.map((r, i) => [x(i), y(r.s)])
  const ep = rows.map((r, i) => [x(i), y(r.e)])
  const area = (pts) => pts.length > 1 ? `${smooth(pts)} L${pts.at(-1)[0]},${H} L${pts[0][0]},${H} Z` : ''
  const label = (k) => byMonth ? new Date(k + '-01').toLocaleString('en', { month: 'short' }) : String(Number(k.slice(8)))

  return (
    <Card className="mt-4 p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[13px] text-muted font-medium">{profit >= 0 ? 'Profit' : 'Loss'}</p>
          <p className={`text-[28px] font-extrabold tracking-tight leading-tight ${profit >= 0 ? 'text-pos' : 'text-neg'}`}>{inr(Math.abs(profit))}</p>
        </div>
        <div className="flex flex-col items-end gap-1 text-[12px] font-medium text-muted">
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#6f9a52]" />Sales</span>
          <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-[#d9785f]" />Spent</span>
        </div>
      </div>

      {rows.length > 1 ? (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="w-full h-36 mt-3 overflow-visible" role="img" aria-label={`Sales ${inr(sales)}, spent ${inr(spent)}`}>
            <defs>
              <linearGradient id="gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6f9a52" stopOpacity=".28" /><stop offset="1" stopColor="#6f9a52" stopOpacity="0" /></linearGradient>
              <linearGradient id="gE" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#d9785f" stopOpacity=".22" /><stop offset="1" stopColor="#d9785f" stopOpacity="0" /></linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={H * f} y2={H * f} stroke="var(--line)" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />)}
            <motion.path d={area(sp)} fill="url(#gS)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />
            <motion.path d={area(ep)} fill="url(#gE)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />
            <motion.path d={smooth(sp)} fill="none" stroke="#6f9a52" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: 'easeOut' }} />
            <motion.path d={smooth(ep)} fill="none" stroke="#d9785f" strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: 'easeOut', delay: 0.1 }} />
          </svg>
          <div className="flex justify-between text-[11px] text-muted mt-1">
            <span>{label(rows[0].k)}</span><span>{label(rows[Math.floor((rows.length - 1) / 2)].k)}</span><span>{label(rows.at(-1).k)}</span>
          </div>
        </>
      ) : <p className="text-center text-muted text-sm py-10">Not enough data for a trend yet</p>}

      <div className="grid grid-cols-4 gap-2 mt-4 pt-4 border-t border-line">
        {[
          ['Sales', inr(sales), 'bg-[#6f9a52]'],
          ['Spent', inr(spent), 'bg-[#d9785f]'],
          [profit >= 0 ? 'Profit' : 'Loss', inr(Math.abs(profit)), profit >= 0 ? 'bg-pos' : 'bg-neg'],
          ['Margin', `${margin}%`, 'bg-primary'],
        ].map(([k, v, c]) => (
          <div key={k} className="min-w-0">
            <p className="flex items-center gap-1.5 text-[11px] text-muted font-medium"><span className={`w-1.5 h-3 rounded-full ${c}`} />{k}</p>
            <p className="font-bold text-[14px] tabular-nums mt-0.5 truncate">{v}</p>
          </div>
        ))}
      </div>
    </Card>
  )
}

export default function Expenses() {
  const { expenses, deliveries, users, addExpense, deleteExpense } = useStore()
  const toast = useToast()
  const confirm = useConfirm()
  const [period, setPeriod] = useState('month')
  const [form, setForm] = useState(null)
  const [custom, setCustom] = useState(['', ''])
  const [picker, setPicker] = useState(null) // draft range while the calendar is open
  const [from, to] = period === 'custom' ? custom : range(period)
  const inR = (d) => d >= from && d <= to
  const list = expenses.filter((e) => inR(e.date)).sort((a, b) => b.date.localeCompare(a.date))
  const byCat = EXPENSE_CATS.map((c) => ({ c, v: list.filter((e) => e.category === c).reduce((a, e) => a + e.amount, 0) })).filter((x) => x.v).sort((a, b) => b.v - a.v)
  const max = Math.max(1, ...byCat.map((x) => x.v))

  const save = () => {
    addExpense({ ...form, amount: Number(form.amount) })
    toast(`${inr(form.amount)} expense added`)
    setForm(null)
  }

  return (
    <Page title="Expenses" back action={<IconButton variant="lavender" label="Add expense" onClick={() => setForm({ amount: '', category: 'Ingredients', date: today(), note: '', receipt: '' })}><Icon name="plus" size={22} stroke={2.2} /></IconButton>}>
      <div className="flex items-center gap-2.5">
        <select aria-label="Period" className={`${inputCls} !h-12 rounded-full font-semibold flex-1 sm:flex-none sm:w-56`} value={period}
          onChange={(e) => {
            const v = e.target.value
            if (v === 'custom') setPicker(custom[0] ? custom : ['', ''])
            else setPeriod(v)
          }}>
          <option value="month">This month</option>
          <option value="last">Last month</option>
          <option value="all">All time</option>
          <option value="custom">{period === 'custom' ? `${fmtDate(custom[0])} – ${fmtDate(custom[1])}` : 'Custom range…'}</option>
        </select>
        {period === 'custom' && (
          <button type="button" onClick={() => setPicker(custom)} aria-label="Change dates"
            className="h-12 w-12 shrink-0 rounded-full bg-surface ring-1 ring-line grid place-items-center"><Icon name="calendar" size={18} /></button>
        )}
      </div>

      <TrendCard key={period + from + to} period={period} from={from} to={to}
        expenses={list} deliveries={deliveries.filter((d) => inR(d.date))} />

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
                <p className="font-medium leading-snug break-words">{e.category}{e.note && ` · ${e.note}`}</p>
                <p className="text-sm text-muted">{fmtDate(e.date)} · {users.find((u) => u.id === e.by)?.name || '—'}</p>
              </div>
              <span className="font-semibold tabular-nums">{inr(e.amount)}</span>
              <button onClick={async () => { if (await confirm({ title: 'Delete this expense?', body: `${e.category} · ${inr(e.amount)} will be removed permanently.` })) { deleteExpense(e.id); toast('Expense removed') } }} aria-label="Delete expense" className="w-9 h-9 rounded-full grid place-items-center text-muted"><Icon name="trash" size={16} /></button>
            </div>
          ))}
        </Card>
      </Section>

      <Sheet open={!!picker} onClose={() => setPicker(null)} title="Custom range" footer={picker && (
        <Button className="w-full" disabled={!picker[0]} onClick={() => {
          const r = [picker[0], picker[1] || picker[0]]
          setCustom(r); setPeriod('custom'); setPicker(null)
        }}>
          {picker[0] ? `Show ${fmtDate(picker[0])}${picker[1] && picker[1] !== picker[0] ? ` – ${fmtDate(picker[1])}` : ''}` : 'Pick a start date'}
        </Button>
      )}>
        {picker && (
          <>
            <p className="text-[13px] text-muted mb-4">{!picker[0] ? 'Tap the first day' : !picker[1] ? 'Now tap the last day (or apply for a single day)' : 'Tap any day to start over'}</p>
            <RangeCalendar value={picker} onChange={setPicker} />
          </>
        )}
      </Sheet>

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
