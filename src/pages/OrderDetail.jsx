import { useParams } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Card, Empty, Icon, Page, Section, StoreIcon, ZoomImg } from '../components/ui.jsx'
import { OrderActions, StatusPill, payLabel } from '../components/orders.jsx'
import { FLOW, STEP_LABEL, clock, fmtDate, inr, mapsUrl, orderQty, orderTotal, useStore } from '../data/store.jsx'

export default function OrderDetail() {
  const { id } = useParams()
  const { orders, bakeries, users, me, stats } = useStore()
  const o = orders.find((x) => x.id === id)
  if (!o || (me.role === 'user' && o.bakeryId !== me.bakeryId) || (me.role === 'delivery' && o.deliveryId !== me.id))
    return <Page title="Order" back><Empty title="Order not found" /></Page>

  const b = bakeries.find((x) => x.id === o.bakeryId)
  const partner = users.find((u) => u.id === o.deliveryId)
  const done = (s) => o.history.find((h) => h.s === s)
  const steps = o.status === 'cancelled' ? [...FLOW.filter((s) => done(s)), 'cancelled'] : FLOW
  const showAddress = me.role !== 'user'
  const due = stats.perBakery[o.bakeryId]?.balance || 0

  return (
    <Page narrow title={`Order #${o.id.slice(-4).toUpperCase()}`} back>
      {/* Bakery */}
      <Card className="overflow-hidden">
        {b?.photo && <img src={b.photo} alt="" className="w-full h-36 object-cover" />}
        <div className="p-4 flex items-start gap-3">
          {!b?.photo && <StoreIcon size={46} />}
          <div className="flex-1 min-w-0">
            <p className="text-lg font-semibold">{b?.name}</p>
            {showAddress && <p className="text-sm text-muted">{b?.address || b?.area}</p>}
            <p className="text-sm text-muted mt-0.5">Deliver by {fmtDate(o.dueDate)}</p>
          </div>
          <StatusPill status={o.status} />
        </div>
        {showAddress && (
          <div className="grid grid-cols-2 gap-2 px-4 pb-4">
            <a href={`tel:${b?.phone}`} className="h-11 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2"><Icon name="phone" size={17} />Call</a>
            <a href={mapsUrl(b || {})} target="_blank" rel="noreferrer" className="h-11 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2"><Icon name="nav" size={17} />Directions</a>
          </div>
        )}
      </Card>

      {/* Actions */}
      <div className="mt-4"><OrderActions o={o} full /></div>

      {/* Timeline */}
      <Section title="Tracking">
        <Card className="p-4">
          {steps.map((s, i) => {
            const h = [...o.history].reverse().find((x) => x.s === s)
            const on = !!h
            const by = h && users.find((u) => u.id === h.by)?.name
            return (
              <div key={s} className="relative flex gap-3 pb-4 last:pb-0">
                {i < steps.length - 1 && <span className={`absolute left-[11px] top-6 bottom-0 w-0.5 ${on && done(steps[i + 1]) ? 'bg-lime' : 'bg-line'}`} />}
                <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: i * 0.05 }}
                  className={`relative z-10 w-6 h-6 rounded-full grid place-items-center shrink-0 ${on ? (s === 'cancelled' ? 'bg-salmon' : 'bg-lime') + ' text-tile-fg' : 'bg-surface-2 ring-1 ring-line'}`}>
                  {on && <Icon name={s === 'cancelled' ? 'x' : 'check'} size={14} stroke={3} />}
                </motion.span>
                <div className="flex-1 -mt-0.5">
                  <p className={on ? 'font-semibold' : 'text-muted'}>{STEP_LABEL[s]}</p>
                  {h && <p className="text-sm text-muted">{clock(h.at)} · {new Date(h.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}{by && ` · ${by}`}{h.note && ` · ${h.note}`}</p>}
                  {s === 'ready' && partner && on && <p className="text-sm text-muted">Delivery partner: <span className="text-fg font-medium">{partner.name}</span></p>}
                </div>
              </div>
            )
          })}
        </Card>
      </Section>

      {/* Proof */}
      {o.status === 'delivered' && (
        <Section title="Proof of delivery">
          {o.proof ? <ZoomImg src={o.proof} className="w-full max-h-72 rounded-[24px] shadow-card" alt="Delivery proof" />
            : <Card className="p-4 text-sm text-muted">No photo attached</Card>}
        </Section>
      )}

      {/* Items */}
      <Section title="Items">
        <Card className="p-4 space-y-2.5">
          {o.items.map((it) => (
            <div key={it.productId + it.name} className="flex justify-between gap-3">
              <span><span className="font-semibold">{it.qty}×</span> {it.name}</span>
              <span className="tabular-nums text-muted">{inr(it.qty * it.price)}</span>
            </div>
          ))}
          <div className="border-t border-line pt-2.5 flex justify-between font-bold text-lg">
            <span>{orderQty(o)} pcs</span><span>{inr(orderTotal(o))}</span>
          </div>
          {o.note && <p className="text-sm bg-surface-2 rounded-xl px-3 py-2">“{o.note}”</p>}
        </Card>
      </Section>

      {/* Payment */}
      <Section title="Payment">
        <Card className="p-4 flex items-center gap-3">
          <span className="w-10 h-10 rounded-full bg-lime text-tile-fg grid place-items-center"><Icon name="wallet" size={20} /></span>
          <div className="flex-1">
            <p className="font-semibold">{payLabel(o)}</p>
            {me.role !== 'user' && due > 0 && <p className="text-sm text-neg">Bakery outstanding {inr(due)}</p>}
          </div>
        </Card>
      </Section>

      {partner && (
        <Section title="Delivery partner">
          <Card className="p-4 flex items-center gap-3">
            <span className="w-10 h-10 rounded-full bg-lavender text-tile-fg grid place-items-center font-bold">{partner.name[0]}</span>
            <p className="flex-1 font-semibold">{partner.name}</p>
            <a href={`tel:${partner.phone}`} aria-label={`Call ${partner.name}`} className="w-11 h-11 rounded-full bg-surface-2 grid place-items-center"><Icon name="phone" size={18} /></a>
          </Card>
        </Section>
      )}
    </Page>
  )
}
