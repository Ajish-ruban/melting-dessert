import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { AnimatedNumber, Button, Card, Empty, Icon, IconButton, Page, Pill, Section, Segmented, spring } from '../components/ui.jsx'
import { dAmt, fmtDate, inr, isActive, mapsUrl, orderQty, orderTotal, useStore } from '../data/store.jsx'
import { StatusPill } from '../components/orders.jsx'

const longDate = (iso) => new Date(iso + 'T00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ (\d{4})$/, ', $1')

export default function BakeryDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { bakeries, deliveries, payments, orders, stats } = useStore()
  const [tab, setTab] = useState('all')
  const b = bakeries.find((x) => x.id === id)
  if (!b) return <Page title="Not found" back><Empty title="This bakery doesn't exist" /></Page>
  const s = stats.perBakery[id]
  const due = s.balance > 0

  const history = [
    ...deliveries.filter((d) => d.bakeryId === id).map((d) => ({ ...d, kind: 'delivery' })),
    ...payments.filter((p) => p.bakeryId === id && p.status !== 'rejected').map((p) => ({ ...p, kind: 'payment' })),
  ]
    .filter((h) => tab === 'all' || h.kind === tab)
    .sort((a, b) => b.date.localeCompare(a.date))

  const pending = orders.filter((o) => o.bakeryId === id && isActive(o))

  return (
    <Page narrow
      title={b.name}
      back
      action={<IconButton label="Edit bakery" onClick={() => nav(`/bakeries/${id}/edit`)}><Icon name="edit" size={19} /></IconButton>}
    >
      {/* Photo + address */}
      {b.photo && <img src={b.photo} alt="" className="w-full h-44 object-cover rounded-[24px] shadow-card mb-3" />}
      {b.address && (
        <a href={mapsUrl(b)} target="_blank" rel="noreferrer" className="flex items-center gap-3 bg-surface rounded-[20px] shadow-card p-3 mb-3">
          <span className="w-10 h-10 rounded-full bg-lavender text-tile-fg grid place-items-center shrink-0"><Icon name="pin" size={19} /></span>
          <span className="flex-1 text-sm">{b.address}</span>
          <Icon name="nav" size={18} className="text-muted" />
        </a>
      )}

      {/* Outstanding balance */}
      <Card className="relative overflow-hidden p-5 pl-7">
        <span className={`absolute left-0 top-4 bottom-4 w-1.5 rounded-r-full ${due ? 'bg-salmon' : 'bg-lime'}`} />
        <div className="flex items-start justify-between">
          <div>
            <p className="text-lg text-muted">Outstanding Balance</p>
            <p className="text-[40px] leading-tight font-bold tracking-tight"><AnimatedNumber value={Math.max(0, s.balance)} format={inr} /></p>
          </div>
          {b.phone && (
            <motion.a whileTap={{ scale: 0.9 }} href={`tel:${b.phone}`} aria-label={`Call ${b.owner || b.name}`} className="w-11 h-11 rounded-full bg-surface-2 grid place-items-center">
              <Icon name="phone" size={19} />
            </motion.a>
          )}
        </div>
        <p className="text-sm text-muted mt-1">{[b.owner, b.area, `${inr(b.rate)}/pc`].filter(Boolean).join(' · ')}</p>
        {(s.dueDate || s.nextOrder || s.awaiting > 0) && (
          <div className="flex gap-1.5 flex-wrap mt-2">
            {s.dueDate && <Pill tone="lavender">Due {fmtDate(s.dueDate)}</Pill>}
            {s.nextOrder && <Pill tone="lavender">Next order</Pill>}
            {s.awaiting > 0 && <Pill tone="muted">{inr(s.awaiting)} to verify</Pill>}
          </div>
        )}
      </Card>

      <div className="grid grid-cols-2 gap-3 mt-3">
        <Card className="relative p-4 pl-6">
          <span className="absolute left-3 top-4 bottom-4 w-1 rounded-full bg-fg/80" />
          <p className="text-[28px] font-bold leading-tight"><AnimatedNumber value={s.qty} /></p>
          <p className="text-muted">Brownies supplied</p>
        </Card>
        <Card className="relative p-4 pl-6">
          <span className="absolute left-3 top-4 bottom-4 w-1 rounded-full bg-lime" />
          <p className="text-[28px] font-bold leading-tight"><AnimatedNumber value={s.paid} format={inr} /></p>
          <p className="text-muted">Paid</p>
        </Card>
      </div>

      {pending.length > 0 && (
        <Section title="Active Orders">
          <div className="space-y-2">
            {pending.map((o) => (
              <Link key={o.id} to={`/orders/${o.id}`} className="block">
                <Card className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{orderQty(o)} Brownies · {inr(orderTotal(o))}</p>
                    <p className="text-sm text-muted">{longDate(o.dueDate)}{o.note && ` · ${o.note}`}</p>
                  </div>
                  <StatusPill status={o.status} />
                </Card>
              </Link>
            ))}
          </div>
        </Section>
      )}

      <Section title="Transaction History">
        <Segmented id="hist" value={tab} onChange={setTab} options={[{ value: 'all', label: 'All' }, { value: 'delivery', label: 'Deliveries' }, { value: 'payment', label: 'Payments' }]} />
        <div className="relative mt-5 pl-1">
          {history.length > 0 && <span className="absolute left-[13px] top-3 bottom-3 w-px bg-line" />}
          <AnimatePresence mode="popLayout" initial={false}>
            {history.map((h, i) => (
              <motion.div
                key={h.id + tab}
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0, transition: { ...spring, delay: i * 0.04 } }}
                exit={{ opacity: 0 }}
                className="relative flex items-start gap-4 pb-5"
              >
                <span className={`relative z-10 mt-1 w-[18px] h-[18px] rounded-full border-[2.5px] bg-bg ${h.kind === 'payment' ? 'border-lime' : 'border-lavender'}`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-muted">{longDate(h.date)}</p>
                  <p className="text-lg font-semibold">
                    {h.kind === 'delivery' ? `${h.qty} Brownies · ${inr(dAmt(h))}` : `${h.status === 'unverified' ? 'Awaiting verification' : 'Payment received'} · ${inr(h.amount)}`}
                  </p>
                </div>
                <Pill tone={h.kind === 'payment' ? 'lime' : 'lavender'} className="mt-1">{h.kind === 'payment' ? h.method : 'Delivery'}</Pill>
              </motion.div>
            ))}
          </AnimatePresence>
          {history.length === 0 && <Empty icon="calendar" title="No transactions yet" />}
        </div>
      </Section>

      {/* Primary actions */}
      <div className="space-y-3 mt-2">
        <Button className="w-full" onClick={() => nav(`/add?type=delivery&bakery=${id}`)}><Icon name="plus" size={22} stroke={2} /> Add delivery</Button>
        <Button variant="outline" className="w-full" onClick={() => nav(`/add?type=payment&bakery=${id}`)}><Icon name="rupee" size={20} /> Record payment</Button>
      </div>
    </Page>
  )
}
