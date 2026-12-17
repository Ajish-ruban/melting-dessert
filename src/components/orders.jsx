import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ActionBtn, Button, Card, Chip, Field, Icon, PhotoInput, Pill, Segmented, Sheet, StoreIcon, haptic, inputCls, useConfirm, useToast } from './ui.jsx'
import { PAY_MODES, STATUS, dayOffset, fmtDate, inr, isActive, isStaff, orderQty, orderTotal, today, useStore } from '../data/store.jsx'

export function StatusPill({ status }) {
  const s = STATUS[status] || STATUS.placed
  return <Pill tone={s.tone}>{s.label}</Pill>
}

export function OrderCard({ o, children }) {
  const { bakeries } = useStore()
  const b = bakeries.find((x) => x.id === o.bakeryId)
  const overdue = isActive(o) && o.dueDate < today()
  return (
    <Card className="p-4 min-w-0 overflow-hidden">
      <Link to={`/orders/${o.id}`} className="block min-w-0">
        <div className="flex items-start gap-3">
          <StoreIcon size={46} src={b?.photo} />
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold truncate">{b?.name}</p>
            <p className="text-[15px] text-muted truncate">{o.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}</p>
            <p className="text-sm text-muted truncate">
              {overdue && <span className="text-neg font-semibold">Overdue · </span>}
              Due {fmtDate(o.dueDate)} · {inr(orderTotal(o))}
            </p>
          </div>
          <StatusPill status={o.status} />
        </div>
        {o.note && <p className="mt-2 ml-[58px] text-sm bg-surface-2 rounded-xl px-3 py-2 truncate">“{o.note}”</p>}
      </Link>
      {children && <div className="mt-3">{children}</div>}
    </Card>
  )
}

/* Buttons for whatever the current user can do with this order next. */
export function OrderActions({ o, full = false }) {
  const { me, users, advance } = useStore()
  const toast = useToast()
  const [assign, setAssign] = useState(false)
  const [deliver, setDeliver] = useState(false)
  const confirm = useConfirm()
  if (!me) return null
  const staff = isStaff(me)
  const chef = me.role === 'chef'
  const mine = me.role === 'delivery' && o.deliveryId === me.id
  const go = (s, msg) => { haptic(15); advance(o.id, s); toast(msg) }

  const btns = []
  if (staff && o.status === 'placed') btns.push(<ActionBtn key="acc" icon="check" onClick={() => go('accepted', 'Accepted · chef notified')}>Accept order</ActionBtn>)
  if (chef && o.status === 'accepted') btns.push(<ActionBtn key="prep" icon="chef" onClick={() => go('preparing', 'Baking started · customer notified')}>Start baking</ActionBtn>)
  if ((staff || chef) && o.status === 'preparing') btns.push(<ActionBtn key="rdy" tone="lime" icon="truck" onClick={() => setAssign(true)}>Ready · send out</ActionBtn>)
  if (staff && o.status === 'ready') btns.push(<ActionBtn key="re" tone="ghost" icon="users" onClick={() => setAssign(true)}>Reassign</ActionBtn>)
  // Only the assigned delivery partner can confirm pickup, so nobody else marks it by accident.
  if (mine && o.status === 'ready') btns.push(<ActionBtn key="pick" tone="lime" icon="box" onClick={() => go('out', 'Picked up · customer notified')}>Picked up</ActionBtn>)
  if (mine && o.status === 'out') btns.push(<ActionBtn key="del" tone="lime" icon="camera" onClick={() => setDeliver(true)}>Mark delivered</ActionBtn>)
  if (staff && full && ['placed', 'accepted'].includes(o.status)) btns.push(<ActionBtn key="cx" tone="outline" icon="x" onClick={async () => { if (await confirm({ title: 'Cancel this order?', body: 'The bakery and kitchen will be notified. This can’t be undone.', action: 'Cancel order', cancel: 'Keep order', icon: 'x' })) go('cancelled', 'Order cancelled') }}>Cancel</ActionBtn>)
  if (chef && o.status === 'placed') return <p className="text-sm text-muted text-center py-1">Waiting for admin to accept</p>
  const rider = users.find((u) => u.id === o.deliveryId)
  // Steps owned by one role show a status line to everyone else instead of a button.
  const say = (icon, text) => (
    <p className="w-full flex items-center justify-center gap-2 text-[13px] text-muted bg-surface-2 rounded-full py-2.5 px-3 text-center">
      <Icon name={icon} size={16} /> {text}
    </p>
  )
  const waiting =
    !chef && o.status === 'accepted' ? say('chef', 'Waiting for the chef to start baking')
    : !mine && o.status === 'ready' && rider ? say('truck', `Waiting for ${rider.name} to pick up`)
    : !mine && o.status === 'out' && rider ? say('truck', `Out with ${rider.name} · they’ll mark it delivered`)
    : null
  if (!btns.length && !waiting) return null

  return (
    <>
      {waiting && <div className={btns.length ? 'mb-2' : ''}>{waiting}</div>}
      <div className="flex gap-2 flex-wrap [&>*]:min-w-[45%]">{btns}</div>
      <AssignSheet o={o} open={assign} onClose={() => setAssign(false)} />
      <DeliverSheet o={o} open={deliver} onClose={() => setDeliver(false)} />
    </>
  )
}

function AssignSheet({ o, open, onClose }) {
  const { users, orders, advance } = useStore()
  const toast = useToast()
  const partners = users.filter((u) => u.role === 'delivery')
  const load = (id) => orders.filter((x) => x.deliveryId === id && ['ready', 'out'].includes(x.status)).length
  const pick = (u) => {
    advance(o.id, 'ready', { deliveryId: u.id })
    toast(`Sent to ${u.name} · notified`)
    onClose()
  }
  return (
    <Sheet open={open} onClose={onClose} title="Hand over to">
      <p className="text-sm text-muted mb-3 px-1">The delivery partner gets a notification right away.</p>
      <div className="space-y-2">
        {partners.map((u) => (
          <motion.button key={u.id} whileTap={{ scale: 0.98 }} onClick={() => pick(u)}
            className={`w-full flex items-center gap-3 p-3 rounded-[20px] text-left bg-surface shadow-card ${o.deliveryId === u.id ? 'ring-2 ring-lime' : ''}`}>
            <span className="w-11 h-11 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold">{u.name[0]}</span>
            <div className="flex-1">
              <p className="font-semibold">{u.name}</p>
              <p className="text-sm text-muted">{load(u.id) ? `${load(u.id)} active deliveries` : 'Free now'}</p>
            </div>
            <Icon name="chevron" size={18} className="text-muted" />
          </motion.button>
        ))}
      </div>
    </Sheet>
  )
}

function DeliverSheet({ o, open, onClose }) {
  const { deliver, stats } = useStore()
  const toast = useToast()
  const total = orderTotal(o)
  const oldDue = Math.max(0, stats.perBakery[o.bakeryId]?.balance || 0)
  const [proof, setProof] = useState('')
  const [mode, setMode] = useState(o.payment?.mode || 'now')
  const [method, setMethod] = useState('Cash')
  const [amount, setAmount] = useState(String(total))
  const [due, setDue] = useState(o.payment?.dueDate || dayOffset(7))
  const valid = proof && (mode !== 'now' || Number(amount) > 0)

  const submit = () => {
    deliver(o.id, { proof, mode, method, amount: Number(amount), dueDate: due })
    toast(mode === 'now' ? `Delivered · ${inr(amount)} sent for verification` : 'Delivered · admin notified')
    onClose()
  }
  const dueChips = [{ v: dayOffset(3), l: '3 days' }, { v: dayOffset(7), l: '1 week' }, { v: dayOffset(14), l: '2 weeks' }]

  return (
    <Sheet open={open} onClose={onClose} title="Complete delivery">
      <div className="space-y-5">
        <Field label="Proof of delivery" hint="Photo of the handed-over order, or a screenshot of the owner's confirmation.">
          <PhotoInput value={proof} onChange={setProof} label="Upload photo / screenshot" />
        </Field>

        <Field label={`Payment · order ${inr(total)}`}>
          <Segmented id="paymode" value={mode} onChange={setMode}
            options={Object.entries(PAY_MODES).map(([v, x]) => ({ value: v, label: x.short }))} />
        </Field>

        {mode === 'now' && (
          <>
            <div className="relative bg-surface rounded-[24px] shadow-card ring-1 ring-line">
              <span className="absolute left-5 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted">₹</span>
              <input type="number" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Amount collected"
                className="w-full h-16 bg-transparent pl-11 pr-4 text-3xl font-bold outline-none" />
            </div>
            <div className="flex gap-2 flex-wrap -mt-2">
              <Chip active={Number(amount) === total} onClick={() => setAmount(String(total))}>This order</Chip>
              {oldDue > 0 && <Chip active={Number(amount) === total + oldDue} onClick={() => setAmount(String(total + oldDue))}>+ old dues {inr(oldDue)}</Chip>}
            </div>
            <Segmented id="collect" value={method} onChange={setMethod} options={['Cash', 'UPI'].map((v) => ({ value: v, label: v }))} />
          </>
        )}
        {mode === 'later' && (
          <Field label="Owner will pay by">
            <div className="flex gap-2 flex-wrap">
              {dueChips.map((c) => <Chip key={c.l} active={due === c.v} onClick={() => setDue(c.v)}>{c.l}</Chip>)}
              <input type="date" value={due} min={today()} onChange={(e) => e.target.value && setDue(e.target.value)} className={`${inputCls} !h-11 !w-auto rounded-full`} aria-label="Due date" />
            </div>
          </Field>
        )}
        {mode === 'next' && <p className="text-sm text-muted bg-surface-2 rounded-2xl p-3">{inr(total)} will be added to the bakery's dues and collected with their next order.</p>}

        <Button variant="lime" className="w-full" disabled={!valid} onClick={submit}>
          <Icon name="check" size={22} stroke={2.4} /> {proof ? 'Confirm delivered' : 'Add proof to continue'}
        </Button>
      </div>
    </Sheet>
  )
}

export const payLabel = (o) => {
  const p = o.payment || {}
  if (o.status === 'delivered' && p.mode === 'now') return `Paid ${inr(p.collected)} · ${p.method}`
  if (p.mode === 'later') return `Pay later${p.dueDate ? ` · by ${fmtDate(p.dueDate)}` : ''}`
  return PAY_MODES[p.mode || 'now'].label
}
export { orderQty }
