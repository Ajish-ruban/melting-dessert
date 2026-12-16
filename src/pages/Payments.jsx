import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ActionBtn, Card, Empty, Icon, Page, Pill, Segmented, StoreIcon, Tile, ZoomImg, listVariants, spring, useToast } from '../components/ui.jsx'
import { payText, payTone } from './Account.jsx'
import { fmtDate, inr, timeAgo, today, useStore } from '../data/store.jsx'

export default function Payments() {
  const { payments, bakeries, users, stats, verifyPayment } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [tab, setTab] = useState(stats.unverified.length ? 'verify' : 'dues')
  const bakery = (id) => bakeries.find((b) => b.id === id) || {}
  const who = (id) => users.find((u) => u.id === id)

  const dues = bakeries
    .map((b) => ({ ...b, ...stats.perBakery[b.id] }))
    .filter((b) => b.balance > 0)
    .sort((a, b) => (a.dueDate || '9').localeCompare(b.dueDate || '9') || b.balance - a.balance)
  const history = payments.filter((p) => p.status !== 'unverified')

  const act = (p, ok) => { verifyPayment(p.id, ok); toast(ok ? `${inr(p.amount)} verified` : 'Payment rejected', ok ? 'lime' : 'lavender') }

  return (
    <Page title="Payments">
      <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 md:max-w-xl">
        <Tile tone="salmon" icon="rupee" label="Outstanding" value={stats.totalBalance} format={inr} onClick={() => setTab('dues')} />
        <Tile tone="lavender" icon="shield" label="To verify" value={stats.unverified.reduce((a, p) => a + p.amount, 0)} format={inr} onClick={() => setTab('verify')} />
      </motion.div>

      <Segmented id="paytab" className="mt-5 md:max-w-xl" value={tab} onChange={setTab}
        options={[{ value: 'verify', label: `Verify · ${stats.unverified.length}` }, { value: 'dues', label: `Dues · ${dues.length}` }, { value: 'history', label: 'History' }]} />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start mt-4">
        {tab === 'verify' && (
          <AnimatePresence mode="popLayout" initial={false}>
            {stats.unverified.map((p, i) => {
              const by = who(p.by)
              return (
                <motion.div key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.04 } }} exit={{ opacity: 0, x: 80 }}>
                  <Card className="p-4">
                    <div className="flex items-start gap-3">
                      <StoreIcon size={46} src={bakery(p.bakeryId).photo} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate">{bakery(p.bakeryId).name}</p>
                        <p className="text-2xl font-bold">{inr(p.amount)} <span className="text-base font-medium text-muted">· {p.method}</span></p>
                        <p className="text-sm text-muted">{by ? `${by.role === 'delivery' ? 'Collected by' : 'Reported by'} ${by.name}` : ''}{p.at && ` · ${timeAgo(p.at)}`}</p>
                        {p.note && <p className="text-sm text-muted">“{p.note}”</p>}
                      </div>
                      {p.proof && <ZoomImg src={p.proof} className="w-16 h-16 rounded-xl" alt="Payment screenshot" />}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <ActionBtn tone="outline" icon="x" onClick={() => act(p, false)}>Reject</ActionBtn>
                      <ActionBtn tone="lime" icon="check" onClick={() => act(p, true)}>Verify</ActionBtn>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
        )}
        {tab === 'verify' && stats.unverified.length === 0 && <Empty icon="shield" title="All payments verified" />}

        {tab === 'dues' && dues.map((b) => {
          const overdue = b.dueDate && b.dueDate < today()
          return (
            <Card key={b.id} className="p-4">
              <div className="flex items-start gap-3">
                <StoreIcon size={46} src={b.photo} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold truncate">{b.name}</p>
                  <div className="flex gap-1.5 flex-wrap mt-1">
                    {b.dueDate && <Pill tone={overdue ? 'salmon' : 'lavender'}>{overdue ? 'Overdue' : 'Due'} {fmtDate(b.dueDate)}</Pill>}
                    {b.nextOrder && <Pill tone="lavender">Next order</Pill>}
                    {b.awaiting > 0 && <Pill tone="muted">{inr(b.awaiting)} to verify</Pill>}
                  </div>
                </div>
                <span className="text-xl font-bold text-neg tabular-nums">{inr(b.balance)}</span>
              </div>
              <div className="flex gap-2 mt-3">
                <a href={`tel:${b.phone}`} className="h-12 flex-1 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2"><Icon name="phone" size={17} />Remind</a>
                <ActionBtn tone="lime" icon="rupee" onClick={() => nav(`/add?type=payment&bakery=${b.id}`)}>Record</ActionBtn>
              </div>
            </Card>
          )
        })}
        {tab === 'dues' && dues.length === 0 && <Empty icon="check" title="No dues" />}

        {tab === 'history' && (
          <Card className="p-1.5 md:col-span-2 xl:col-span-3">
            {history.map((p) => (
              <div key={p.id} className="flex items-center gap-3 p-3">
                <StoreIcon size={40} src={bakery(p.bakeryId).photo} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{bakery(p.bakeryId).name}</p>
                  <p className="text-sm text-muted">{fmtDate(p.date)} · {p.method}{p.verifiedBy && ` · by ${who(p.verifiedBy)?.name}`}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{inr(p.amount)}</p>
                  <Pill tone={payTone[p.status]} className="!text-[11px] !px-2 !py-0.5">{payText[p.status]}</Pill>
                </div>
              </div>
            ))}
          </Card>
        )}
      </div>
    </Page>
  )
}
