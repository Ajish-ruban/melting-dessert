import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AnimatedNumber, Button, Chip, Field, Icon, Page, Segmented, Sheet, StoreIcon, haptic, inputCls, spring, useToast } from '../components/ui.jsx'
import { dayOffset, inr, today, useStore } from '../data/store.jsx'

const types = {
  delivery: { label: 'Delivery', icon: 'truck', btn: 'lavender', cta: 'Save delivery' },
  payment: { label: 'Payment', icon: 'rupee', btn: 'lime', cta: 'Save payment' },
  order: { label: 'Order', icon: 'clipboard', btn: 'salmon', cta: 'Save order' },
}

function Stepper({ value, onChange }) {
  const n = Number(value || 0)
  const set = (v) => { haptic(); onChange(String(Math.max(0, v))) }
  return (
    <div>
      <div className="flex items-center gap-3 bg-surface rounded-[28px] p-2 shadow-card ring-1 ring-line">
        <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={() => set(n - 5)} className="w-14 h-14 rounded-full bg-surface-2 grid place-items-center" aria-label="Minus 5">
          <Icon name="minus" size={22} stroke={2.4} />
        </motion.button>
        <input type="number" inputMode="numeric" min="1" required value={value} onChange={(e) => onChange(e.target.value)} placeholder="0"
          className="flex-1 min-w-0 text-center text-[40px] font-bold bg-transparent outline-none placeholder:text-muted/40" aria-label="Number of brownies" />
        <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={() => set(n + 5)} className="w-14 h-14 rounded-full bg-lavender text-tile-fg grid place-items-center" aria-label="Plus 5">
          <Icon name="plus" size={22} stroke={2.4} />
        </motion.button>
      </div>
      <div className="flex gap-2 mt-3">
        {[10, 20, 30, 50].map((q) => <Chip key={q} active={n === q} onClick={() => onChange(String(q))} className="flex-1">{q}</Chip>)}
      </div>
    </div>
  )
}

export default function AddEntry() {
  const [params] = useSearchParams()
  const { bakeries, stats, addDelivery, addPayment, addOrder } = useStore()
  const nav = useNavigate()
  const toast = useToast()

  const [type, setType] = useState(params.get('type') || 'delivery')
  const [bakeryId, setBakeryId] = useState(params.get('bakery') || '')
  const [picker, setPicker] = useState(false)
  const [search, setSearch] = useState('')
  const [qty, setQty] = useState('')
  const [rate, setRate] = useState('')
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('Cash')
  const [date, setDate] = useState(params.get('type') === 'order' ? dayOffset(1) : today())
  const [note, setNote] = useState('')

  const bakery = bakeries.find((b) => b.id === bakeryId)
  const balance = bakery ? stats.perBakery[bakery.id]?.balance || 0 : 0
  const effRate = rate === '' ? bakery?.rate || 0 : Number(rate)
  const total = Number(qty || 0) * effRate
  const t = types[type]

  const changeType = (v) => { setType(v); setDate(v === 'order' ? dayOffset(1) : today()) }
  const dateChips = type === 'order'
    ? [{ v: today(), l: 'Today' }, { v: dayOffset(1), l: 'Tomorrow' }, { v: dayOffset(2), l: 'In 2 days' }]
    : [{ v: today(), l: 'Today' }, { v: dayOffset(-1), l: 'Yesterday' }]
  const customDate = !dateChips.some((c) => c.v === date)

  const pickerList = useMemo(
    () => bakeries.map((b) => ({ ...b, balance: stats.perBakery[b.id]?.balance || 0 })).filter((b) => (b.name + b.area).toLowerCase().includes(search.toLowerCase())),
    [bakeries, stats, search]
  )
  const valid = bakeryId && (type === 'payment' ? Number(amount) > 0 : Number(qty) > 0)

  const submit = (e) => {
    e.preventDefault()
    if (!valid) return
    if (type === 'delivery') addDelivery({ bakeryId, qty: Number(qty), rate: effRate, date })
    if (type === 'payment') addPayment({ bakeryId, amount: Number(amount), method, date, note })
    if (type === 'order') addOrder({ bakeryId, qty: Number(qty), dueDate: date, note })
    toast(type === 'delivery' ? `${qty} pcs · ${inr(total)} added` : type === 'payment' ? `${inr(amount)} received` : 'Order saved', type === 'payment' ? 'lime' : 'lavender')
    nav(type === 'order' ? '/orders' : `/bakeries/${bakeryId}`, { replace: true })
  }

  return (
    <Page narrow title={`New ${t.label}`} back>
      <form onSubmit={submit} className="space-y-6">
        <Segmented id="type" value={type} onChange={changeType}
          options={Object.entries(types).map(([v, x]) => ({ value: v, label: <><Icon name={x.icon} size={17} />{x.label}</> }))} />

        <Field label="Bakery">
          <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={() => setPicker(true)}
            className="w-full flex items-center gap-3 rounded-[24px] bg-surface p-3 text-left shadow-card ring-1 ring-line">
            {bakery ? (
              <>
                <StoreIcon size={44} src={bakery.photo} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-lg truncate">{bakery.name}</p>
                  <p className="text-sm text-muted">Outstanding <span className={balance > 0 ? 'text-neg font-semibold' : 'text-pos font-semibold'}>{inr(Math.max(0, balance))}</span></p>
                </div>
              </>
            ) : (
              <>
                <span className="w-11 h-11 rounded-full bg-lavender text-tile-fg grid place-items-center"><Icon name="store" size={22} /></span>
                <span className="flex-1 text-muted">Choose a bakery</span>
              </>
            )}
            <Icon name="chevron" size={18} className="text-muted" />
          </motion.button>
        </Field>

        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={type} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.18 }} className="space-y-6">
            {type !== 'payment' && <Field label="Brownies"><Stepper value={qty} onChange={setQty} /></Field>}

            {type === 'delivery' && (
              <Field label="Rate per brownie" hint={bakery ? `Usual price for ${bakery.name} is ${inr(bakery.rate)}` : undefined}>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">₹</span>
                  <input type="number" inputMode="numeric" min="0" className={`${inputCls} pl-9 font-semibold`} placeholder={bakery ? String(bakery.rate) : '—'} value={rate} onChange={(e) => setRate(e.target.value)} />
                </div>
              </Field>
            )}

            {type === 'payment' && (
              <>
                <Field label="Amount received">
                  <div className="relative bg-surface rounded-[28px] shadow-card ring-1 ring-line focus-within:ring-2 focus-within:ring-lime transition">
                    <span className="absolute left-5 top-1/2 -translate-y-1/2 text-3xl font-bold text-muted">₹</span>
                    <input required type="number" inputMode="numeric" min="1" placeholder="0" className="w-full h-20 bg-transparent pl-12 pr-4 text-[40px] font-bold outline-none placeholder:text-muted/40" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  </div>
                </Field>
                {balance > 0 && (
                  <div className="flex gap-2 -mt-3">
                    <Chip active={Number(amount) === balance} onClick={() => setAmount(String(balance))}>Full {inr(balance)}</Chip>
                    <Chip active={Number(amount) === Math.round(balance / 2)} onClick={() => setAmount(String(Math.round(balance / 2)))}>Half</Chip>
                  </div>
                )}
                <Field label="Paid by">
                  <Segmented id="method" value={method} onChange={setMethod} options={[{ value: 'Cash', label: 'Cash' }, { value: 'UPI', label: 'UPI' }, { value: 'Bank', label: 'Bank' }]} />
                </Field>
              </>
            )}

            <Field label={type === 'order' ? 'Deliver by' : 'Date'}>
              <div className="flex gap-2 flex-wrap">
                {dateChips.map((c) => <Chip key={c.l} active={date === c.v} onClick={() => setDate(c.v)}>{c.l}</Chip>)}
                <label className={`relative h-11 px-5 rounded-full text-[15px] font-medium inline-flex items-center gap-1.5 cursor-pointer ${customDate ? 'bg-fg text-bg' : 'bg-surface text-fg shadow-card'}`}>
                  <Icon name="calendar" size={16} />
                  {customDate ? new Date(date + 'T00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Pick'}
                  <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="absolute inset-0 opacity-0" aria-label="Pick a date" />
                </label>
              </div>
            </Field>

            {type !== 'delivery' && (
              <Field label="Note (optional)">
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === 'order' ? 'e.g. Walnut brownies' : 'e.g. Paid by owner'} />
              </Field>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="sticky bottom-0 -mx-4 px-4 pt-6 pb-[calc(env(safe-area-inset-bottom)+12px)] bg-gradient-to-t from-bg via-bg to-transparent">
          <AnimatePresence>
            {type === 'delivery' && total > 0 && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} transition={spring} className="overflow-hidden">
                <div className="flex items-center justify-between mb-3 px-2">
                  <span className="text-muted">{qty} × {inr(effRate)}</span>
                  <span className="text-2xl font-bold"><AnimatedNumber value={total} format={inr} /></span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          <Button type="submit" variant={t.btn} disabled={!valid} className="w-full"><Icon name="check" size={22} stroke={2.4} /> {t.cta}</Button>
        </div>
      </form>

      <Sheet open={picker} onClose={() => setPicker(false)} title="Choose bakery">
        <div className="relative mb-3">
          <Icon name="search" size={20} className="absolute left-5 top-1/2 -translate-y-1/2 text-muted" />
          <input className={`${inputCls} pl-13 rounded-full`} placeholder="Search bakeries..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="space-y-2">
          {pickerList.map((b) => (
            <motion.button key={b.id} type="button" whileTap={{ scale: 0.98 }}
              onClick={() => { haptic(); setBakeryId(b.id); setPicker(false); setSearch('') }}
              className={`w-full flex items-center gap-3 p-3 rounded-[20px] text-left bg-surface shadow-card ${b.id === bakeryId ? 'ring-2 ring-lavender' : ''}`}>
              <StoreIcon size={42} src={b.photo} />
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{b.name}</p>
                <p className="text-sm text-muted truncate">{b.area} · {inr(b.rate)}/pc</p>
              </div>
              <span className={`text-sm font-semibold tabular-nums ${b.balance > 0 ? 'text-neg' : 'text-pos'}`}>{b.balance > 0 ? inr(b.balance) : 'Paid'}</span>
            </motion.button>
          ))}
          <button type="button" onClick={() => { setPicker(false); nav('/bakeries/new') }} className="w-full p-4 rounded-[20px] border-2 border-dashed border-line font-semibold flex items-center justify-center gap-2">
            <Icon name="plus" size={18} /> Add new bakery
          </button>
        </div>
      </Sheet>
    </Page>
  )
}
