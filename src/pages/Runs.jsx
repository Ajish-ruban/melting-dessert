import { AnimatePresence, motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Card, Empty, Hero, Icon, Page, Pill, Section, StoreIcon, spring } from '../components/ui.jsx'
import { OrderActions, StatusPill, payLabel } from '../components/orders.jsx'
import { inr, mapsUrl, orderQty, orderTotal, today, useStore } from '../data/store.jsx'

export default function Runs() {
  const { orders, bakeries, payments, me } = useStore()
  const mine = orders.filter((o) => o.deliveryId === me.id)
  const active = mine.filter((o) => ['ready', 'out'].includes(o.status)).sort((a, b) => (a.status === 'out' ? -1 : 1) - (b.status === 'out' ? -1 : 1))
  const startOfToday = new Date().setHours(0, 0, 0, 0)
  const doneToday = mine.filter((o) => o.status === 'delivered' && o.deliveredAt >= startOfToday)
  const collected = payments.filter((p) => p.by === me.id && p.date === today()).reduce((a, p) => a + p.amount, 0)
  const bakery = (id) => bakeries.find((b) => b.id === id) || {}

  return (
    <Page greet>
      <Hero label="Collected today" value={collected} format={inr} sub="Cash & UPI sent for admin verification"
        stats={[
          { label: 'To pick up', value: active.filter((o) => o.status === 'ready').length },
          { label: 'On the way', value: active.filter((o) => o.status === 'out').length },
          { label: 'Delivered', value: doneToday.length },
        ]} />

      <Section title="Active runs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start">
          <AnimatePresence mode="popLayout" initial={false}>
            {active.map((o, i) => {
              const b = bakery(o.bakeryId)
              return (
                <motion.div key={o.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.04 } }} exit={{ opacity: 0, x: 80 }}>
                  <Card className="p-4">
                    <Link to={`/orders/${o.id}`} className="flex items-start gap-3">
                      <StoreIcon size={46} src={b.photo} />
                      <div className="flex-1 min-w-0">
                        <p className="text-lg font-semibold truncate">{b.name}</p>
                        <p className="text-sm text-muted">{b.address || b.area}</p>
                        <p className="text-sm mt-1"><span className="font-semibold">{orderQty(o)} pcs</span> · {inr(orderTotal(o))} · {payLabel(o)}</p>
                      </div>
                      <StatusPill status={o.status} />
                    </Link>
                    <div className="grid grid-cols-2 gap-2 my-3">
                      <a href={`tel:${b.phone}`} className="h-11 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2"><Icon name="phone" size={17} />Call</a>
                      <a href={mapsUrl(b)} target="_blank" rel="noreferrer" className="h-11 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2"><Icon name="nav" size={17} />Navigate</a>
                    </div>
                    <OrderActions o={o} />
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
          {active.length === 0 && <Empty icon="truck" title="No deliveries right now" text="You'll get a notification when the kitchen hands one over" />}
        </div>
      </Section>

      {doneToday.length > 0 && (
        <Section title="Delivered today">
          <Card className="p-1.5">
            {doneToday.map((o) => (
              <Link key={o.id} to={`/orders/${o.id}`} className="flex items-center gap-3 p-3 rounded-2xl active:bg-surface-2">
                {o.proof ? <img src={o.proof} alt="" className="w-11 h-11 rounded-xl object-cover" /> : <StoreIcon size={44} />}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{bakery(o.bakeryId).name}</p>
                  <p className="text-sm text-muted">{orderQty(o)} pcs · {payLabel(o)}</p>
                </div>
                <Pill tone="lime">Done</Pill>
              </Link>
            ))}
          </Card>
        </Section>
      )}
    </Page>
  )
}
