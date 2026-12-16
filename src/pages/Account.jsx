import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Hero, Button, Card, Chip, Icon, Page, Pill, Section, Sheet, StoreIcon, ThemeToggle, ZoomImg, haptic, useToast } from '../components/ui.jsx'
import { fmtDate, inr, today, useStore } from '../data/store.jsx'

const METHODS = [
  { id: 'gpay', label: 'Google Pay', short: 'G', kind: 'UPI', hint: 'UPI', color: '#4285F4' },
  { id: 'phonepe', label: 'PhonePe', short: 'Pe', kind: 'UPI', hint: 'UPI', color: '#5f259f' },
  { id: 'paytm', label: 'Paytm', short: 'P', kind: 'UPI', hint: 'UPI / wallet', color: '#00baf2' },
  { id: 'card', label: 'Debit / Credit card', short: '▭', kind: 'Card', hint: 'Visa, Mastercard, RuPay', color: '#3a2318' },
]

export const payTone = { verified: 'lime', unverified: 'lavender', rejected: 'salmon' }
export const payText = { verified: 'Verified', unverified: 'Checking', rejected: 'Rejected' }

export default function Account() {
  const { me, bakeries, payments, stats, reportPayment, logout } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const b = bakeries.find((x) => x.id === me.bakeryId)
  const s = stats.perBakery[me.bakeryId] || {}
  const due = Math.max(0, s.balance || 0)
  const mine = payments.filter((p) => p.bakeryId === me.bakeryId)

  const [open, setOpen] = useState(false)
  const [amount, setAmount] = useState('')
  const [method, setMethod] = useState('gpay')
  const [stage, setStage] = useState('form') // form | paying | done
  const pay = () => {
    haptic(15)
    setStage('paying')
    setTimeout(() => {
      const m = METHODS.find((x) => x.id === method)
      reportPayment({ bakeryId: me.bakeryId, amount: Number(amount), method: m.kind, note: `Paid online · ${m.label}` })
      setStage('done')
      haptic([30, 50, 30])
    }, 1400)
  }
  const close = () => { setOpen(false); setTimeout(() => setStage('form'), 300) }

  if (!b) return <Page title="Account"><p className="text-muted">No bakery linked to your account.</p></Page>

  return (
    <Page narrow title="Account" action={<ThemeToggle />}>
      <Card className="overflow-hidden">
        {b.photo && <img src={b.photo} alt="" className="w-full h-36 object-cover" />}
        <div className="p-4 flex items-center gap-3">
          {!b.photo && <StoreIcon size={46} />}
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold">{b.name}</p>
            <p className="text-sm text-muted">{b.address || b.area}</p>
          </div>
        </div>
      </Card>

      <Hero className="mt-4" label="Amount due" value={due} format={inr}
        sub={s.dueDate ? `${s.dueDate < today() ? 'Overdue since' : 'Due by'} ${fmtDate(s.dueDate)}` : s.nextOrder ? 'Collected with your next order' : due > 0 ? 'Pay anytime' : 'All settled — thank you!'}
        stats={[{ label: 'Total ordered', value: s.given || 0, format: inr }, { label: 'Paid', value: s.paid || 0, format: inr }, { label: 'Verifying', value: s.awaiting || 0, format: inr }]}>
        {due > 0 && (
          <button onClick={() => { setAmount(String(due)); setStage('form'); setOpen(true) }} className="mt-4 w-full h-12 rounded-full bg-[#fbf4ec] text-cocoa font-semibold flex items-center justify-center gap-2">
            <Icon name="wallet" size={18} /> Pay now · {inr(due)}
          </button>
        )}
      </Hero>

      <Section title="Payment history">
        <Card className="p-1.5">
          {mine.length === 0 && <p className="text-center text-muted py-8">No payments yet</p>}
          {mine.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-3">
              {p.proof ? <ZoomImg src={p.proof} className="w-10 h-10 rounded-xl" /> : <span className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="rupee" size={18} /></span>}
              <div className="flex-1 min-w-0">
                <p className="font-semibold">{inr(p.amount)} · {p.method}</p>
                <p className="text-sm text-muted truncate">{fmtDate(p.date)}{p.note && ` · ${p.note}`}</p>
              </div>
              <Pill tone={payTone[p.status]}>{payText[p.status]}</Pill>
            </div>
          ))}
        </Card>
      </Section>

      <Card className="p-1.5 mt-6">
        <button onClick={() => { logout(); nav('/login') }} className="w-full flex items-center gap-3 p-3 rounded-2xl active:bg-surface-2">
          <span className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="logout" size={19} /></span>
          <span className="flex-1 text-left font-medium">Sign out</span>
          <span className="text-[13px] text-muted">{me.name}</span>
        </button>
      </Card>

      <Sheet open={open} onClose={stage === 'paying' ? () => {} : close} title={stage === 'done' ? 'Payment sent' : 'Pay now'}
        footer={stage !== 'done' ? (
          <Button className="w-full" disabled={!(Number(amount) > 0) || stage === 'paying'} onClick={pay}>
            {stage === 'paying' ? <><motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: 'linear' }} className="w-5 h-5 rounded-full border-2 border-current border-t-transparent" /> Processing…</> : <>Pay {inr(Number(amount) || 0)}</>}
          </Button>
        ) : <Button className="w-full" onClick={close}>Done</Button>}>
        <AnimatePresence mode="wait">
          {stage === 'done' ? (
            <motion.div key="done" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="text-center py-6">
              <motion.span initial={{ scale: 0 }} animate={{ scale: [0, 1.2, 1] }} transition={{ duration: 0.5 }} className="w-20 h-20 mx-auto rounded-full bg-lime text-tile-fg grid place-items-center">
                <Icon name="check" size={38} stroke={2.6} />
              </motion.span>
              <p className="text-[28px] font-extrabold mt-4">{inr(Number(amount))}</p>
              <p className="text-muted mt-1">Paid via {METHODS.find((x) => x.id === method).label}</p>
              <p className="text-[13px] text-muted mt-3 bg-surface-2 rounded-2xl p-3">The team has been notified. Your balance updates once the admin confirms the payment.</p>
            </motion.div>
          ) : (
            <motion.div key="form" className="space-y-5">
              <div className="text-center">
                <p className="text-[13px] text-muted">Amount to pay</p>
                <div className="flex items-center justify-center mt-1">
                  <span className="text-[34px] font-extrabold text-muted">₹</span>
                  <input type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount"
                    className="w-44 bg-transparent text-[44px] font-extrabold outline-none text-center tabular-nums" />
                </div>
                <div className="flex gap-2 justify-center mt-2">
                  <Chip active={Number(amount) === due} onClick={() => setAmount(String(due))}>Full {inr(due)}</Chip>
                  <Chip active={Number(amount) === Math.round(due / 2)} onClick={() => setAmount(String(Math.round(due / 2)))}>Half</Chip>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-muted mb-2 px-1">Pay with</p>
                <div className="space-y-2">
                  {METHODS.map((m) => {
                    const on = method === m.id
                    return (
                      <button key={m.id} onClick={() => { haptic(); setMethod(m.id) }}
                        className={`w-full flex items-center gap-3 p-3 rounded-[18px] bg-surface text-left ring-1 transition ${on ? 'ring-2 ring-primary' : 'ring-line'}`}>
                        <span className="w-10 h-10 rounded-xl grid place-items-center text-white font-bold text-[13px]" style={{ background: m.color }}>{m.short}</span>
                        <span className="flex-1"><span className="block font-semibold">{m.label}</span><span className="block text-[12px] text-muted">{m.hint}</span></span>
                        <span className={`w-5 h-5 rounded-full grid place-items-center ${on ? 'bg-primary text-on-primary' : 'ring-2 ring-line'}`}>{on && <Icon name="check" size={12} stroke={3} />}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Sheet>
    </Page>
  )
}
