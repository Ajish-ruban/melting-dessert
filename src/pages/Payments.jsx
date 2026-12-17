import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ActionBtn, Card, Empty, Icon, Page, Pill, Segmented, Sheet, StoreIcon, Tile, ZoomImg, inputCls, listVariants, spring, useConfirm, useToast } from '../components/ui.jsx'
import { payText, payTone } from './Account.jsx'
import { fmtDate, inr, timeAgo, today, useStore } from '../data/store.jsx'

export default function Payments() {
  const { payments, bakeries, users, stats, verifyPayment, revertPayment } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const [tab, setTab] = useState(stats.unverified.length ? 'verify' : 'dues')
  const bakery = (id) => bakeries.find((b) => b.id === id) || {}
  const who = (id) => users.find((u) => u.id === id)

  const dues = bakeries
    .map((b) => ({ ...b, ...stats.perBakery[b.id] }))
    .filter((b) => b.balance > 0)
    .sort((a, b) => (a.dueDate || '9').localeCompare(b.dueDate || '9') || b.balance - a.balance)
  const [sort, setSort] = useState('new')
  const when = (p) => p.at || new Date(p.date + 'T12:00').getTime()
  const sorted = (list) => [...list].sort((a, b) => (sort === 'new' ? when(b) - when(a) : when(a) - when(b)))
  const pending = sorted(stats.unverified)
  const history = sorted(payments.filter((p) => p.status !== 'unverified'))

  const [view, setView] = useState(null) // payment whose screenshot is open
  const [open, setOpen] = useState(null) // history payment id shown in the bottom sheet
  const sel = payments.find((p) => p.id === open)
  const revert = async (p) => {
    const ok = await confirm({
      title: p.status === 'verified' ? 'Undo verification?' : 'Undo rejection?',
      body: `${inr(p.amount)} from ${bakery(p.bakeryId).name} will go back to “To verify” and the bakery's balance will update.`,
      action: 'Revert', icon: 'undo',
    })
    if (!ok) return
    revertPayment(p.id); setOpen(null); setTab('verify')
    toast('Moved back to verify', 'lavender')
  }
  const reject = async (p) => {
    if (await confirm({ title: 'Reject this payment?', body: `${inr(p.amount)} from ${bakery(p.bakeryId).name} will be marked rejected and the bakery notified.`, action: 'Reject', icon: 'x' })) { act(p, false) }
  }
  const act = (p, ok) => { verifyPayment(p.id, ok); toast(ok ? `${inr(p.amount)} verified` : 'Payment rejected', ok ? 'lime' : 'lavender') }

  return (
    <Page title="Payments">
      <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 gap-3 md:max-w-xl">
        <Tile tone="salmon" icon="rupee" label="Outstanding" value={stats.totalBalance} format={inr} onClick={() => setTab('dues')} />
        <Tile tone="lavender" icon="shield" label="To verify" value={stats.unverified.reduce((a, p) => a + p.amount, 0)} format={inr} onClick={() => setTab('verify')} />
      </motion.div>

      <Segmented id="paytab" className="mt-5 md:max-w-xl" value={tab} onChange={setTab}
        options={[{ value: 'verify', label: `Verify · ${stats.unverified.length}` }, { value: 'dues', label: `Dues · ${dues.length}` }, { value: 'history', label: 'History' }]} />

      {tab !== 'dues' && (
        <div className="flex items-center justify-between gap-3 mt-4 px-1">
          <p className="text-[13px] text-muted">{(tab === 'verify' ? pending : history).length} payments</p>
          <select aria-label="Sort payments" value={sort} onChange={(e) => setSort(e.target.value)}
            className={`${inputCls} !h-10 !w-auto rounded-full text-[14px] font-semibold`}>
            <option value="new">Newest first</option>
            <option value="old">Oldest first</option>
          </select>
        </div>
      )}

      <div className={`grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start ${tab === 'dues' ? 'mt-4' : 'mt-3'}`}>
        {tab === 'verify' && (
          <AnimatePresence mode="popLayout" initial={false}>
            {pending.map((p, i) => {
              const by = who(p.by)
              return (
                <motion.div key={p.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0, transition: { ...spring, delay: i * 0.04 } }} exit={{ opacity: 0, x: 80 }}>
                  <Card className="p-0 overflow-hidden">
                    {/* Header: bakery + when */}
                    <div className="flex items-center gap-3 px-4 pt-4">
                      <StoreIcon size={40} src={bakery(p.bakeryId).photo} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold truncate leading-tight">{bakery(p.bakeryId).name}</p>
                        <p className="text-[12px] text-muted mt-0.5">{p.at ? timeAgo(p.at) : fmtDate(p.date)}</p>
                      </div>
                      <span className="text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-lavender text-tile-fg">Pending</span>
                    </div>

                    {/* Amount block */}
                    <div className="mx-4 mt-4 rounded-[20px] bg-surface-2 p-4 flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[12px] text-muted font-medium">Amount received</p>
                        <p className="text-[30px] font-extrabold tracking-tight leading-none mt-1 tabular-nums">{inr(p.amount)}</p>
                      </div>
                      <span className="flex items-center gap-1.5 text-[13px] font-semibold bg-surface ring-1 ring-line rounded-full px-3 h-8">
                        <Icon name={p.method === 'Cash' ? 'wallet' : 'rupee'} size={15} />{p.method}
                      </span>
                    </div>

                    {/* Details */}
                    <div className="px-4 mt-3 space-y-1.5 text-[13px]">
                      {by && <p className="flex items-center gap-2 text-muted"><Icon name="user" size={15} />{by.role === 'delivery' ? 'Collected by' : 'Reported by'} <span className="text-fg font-semibold">{by.name}</span></p>}
                    </div>

                    {/* Proof */}
                    {p.proof ? (
                      <button type="button" onClick={() => setView(p)}
                        className="mx-4 mt-3 w-[calc(100%-2rem)] flex items-center gap-3 p-2 pr-4 rounded-[18px] ring-1 ring-line text-left active:bg-surface-2 transition-colors">
                        <img src={p.proof} alt="" className="w-12 h-12 rounded-xl object-cover object-top shrink-0" />
                        <span className="flex-1 min-w-0">
                          <span className="block font-semibold text-[14px]">Payment screenshot</span>
                          <span className="block text-[12px] text-muted">Tap to view full size</span>
                        </span>
                        <Icon name="chevron" size={18} className="text-muted" />
                      </button>
                    ) : (
                      <p className="mx-4 mt-3 flex items-center gap-2 text-[13px] text-muted p-3 rounded-[18px] border border-dashed border-line">
                        <Icon name="camera" size={16} /> No screenshot uploaded
                      </p>
                    )}

                    <div className="flex gap-2 p-4 mt-1">
                      <ActionBtn tone="outline" icon="x" onClick={() => reject(p)}>Reject</ActionBtn>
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
              <button type="button" key={p.id} onClick={() => setOpen(p.id)} className="w-full text-left flex items-center gap-3 p-3 rounded-2xl active:bg-surface-2 hover:bg-surface-2/60 transition-colors">
                <StoreIcon size={40} src={bakery(p.bakeryId).photo} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{bakery(p.bakeryId).name}</p>
                  <p className="text-sm text-muted">{fmtDate(p.date)} · {p.method}{p.verifiedBy && ` · by ${who(p.verifiedBy)?.name}`}</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold tabular-nums">{inr(p.amount)}</p>
                  <Pill tone={payTone[p.status]} className="!text-[11px] !px-2 !py-0.5">{payText[p.status]}</Pill>
                </div>
                <Icon name="chevron" size={16} className="text-muted -mr-1" />
              </button>
            ))}
          </Card>
        )}
      </div>

      {/* History detail */}
      <Sheet open={!!sel} onClose={() => setOpen(null)} title="Payment details" footer={sel && (
        <button type="button" onClick={() => revert(sel)}
          className="w-full h-14 rounded-full font-semibold flex items-center justify-center gap-2 ring-[1.5px] ring-[#e0553a]/60 text-[#c8432b] active:bg-[#e0553a]/10">
          <Icon name="undo" size={19} stroke={2.2} /> {sel.status === 'verified' ? 'Revert verification' : 'Revert rejection'}
        </button>
      )}>
        {sel && (() => {
          const b = bakery(sel.bakeryId), by = who(sel.by), checker = who(sel.verifiedBy)
          const row = (k, v) => v ? <div className="flex justify-between gap-4 py-2.5"><span className="text-muted">{k}</span><span className="font-semibold text-right">{v}</span></div> : null
          return (
            <div className="space-y-4">
              {/* Bakery */}
              <div className="flex items-center gap-3 p-3 rounded-[20px] bg-surface ring-1 ring-line">
                <StoreIcon size={48} src={b.photo} />
                <div className="flex-1 min-w-0">
                  <p className="font-bold truncate">{b.name}</p>
                  <p className="text-[13px] text-muted truncate">{[b.owner, b.area].filter(Boolean).join(' · ')}</p>
                </div>
                {b.phone && <a href={`tel:${b.phone}`} aria-label={`Call ${b.name}`} className="w-10 h-10 rounded-full bg-surface-2 grid place-items-center"><Icon name="phone" size={17} /></a>}
              </div>

              {/* Amount */}
              <div className="rounded-[20px] bg-surface-2 p-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-[12px] text-muted font-medium">Amount</p>
                  <p className="text-[30px] font-extrabold tracking-tight leading-none mt-1 tabular-nums">{inr(sel.amount)}</p>
                </div>
                <Pill tone={payTone[sel.status]}>{payText[sel.status]}</Pill>
              </div>

              {/* Details */}
              <div className="text-[14px] divide-y divide-line px-1">
                {row('Method', sel.method)}
                {row('Date', fmtDate(sel.date))}
                {by?.role === 'delivery' && row('Delivery partner', by.name)}
                {row(sel.status === 'verified' ? 'Verified by' : 'Rejected by', checker?.name)}
                {row('Checked', sel.verifiedAt && timeAgo(sel.verifiedAt))}
              </div>

              {/* Screenshot */}
              {sel.proof ? (
                <button type="button" onClick={() => setView(sel)}
                  className="w-full flex items-center gap-3 p-2 pr-4 rounded-[18px] ring-1 ring-line text-left active:bg-surface-2 transition-colors">
                  <img src={sel.proof} alt="" className="w-12 h-12 rounded-xl object-cover object-top shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block font-semibold text-[14px]">Payment screenshot</span>
                    <span className="block text-[12px] text-muted">Tap to view full size</span>
                  </span>
                  <Icon name="chevron" size={18} className="text-muted" />
                </button>
              ) : (
                <p className="flex items-center gap-2 text-[13px] text-muted p-3 rounded-[18px] border border-dashed border-line"><Icon name="camera" size={16} /> No screenshot uploaded</p>
              )}
            </div>
          )
        })()}
      </Sheet>

      {/* Screenshot viewer (portalled so the page's transform can't clip it) */}
      {createPortal(<AnimatePresence>
        {view && (
          <motion.div key="shot" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] bg-black/90 flex flex-col pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
            <div className="flex items-center gap-3 p-4 text-white">
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{bakery(view.bakeryId).name}</p>
                <p className="text-[13px] opacity-70">{inr(view.amount)} · {view.method}{view.at ? ` · ${timeAgo(view.at)}` : ''}</p>
              </div>
              <button onClick={() => setView(null)} aria-label="Close" className="w-11 h-11 rounded-full bg-white/15 grid place-items-center"><Icon name="x" size={20} stroke={2.2} /></button>
            </div>
            <div className="flex-1 min-h-0 grid place-items-center px-4" onClick={() => setView(null)}>
              <motion.img initial={{ scale: 0.94 }} animate={{ scale: 1 }} transition={spring} src={view.proof} alt="Payment screenshot"
                onClick={(e) => e.stopPropagation()} className="max-w-full max-h-full object-contain rounded-2xl" />
            </div>
            <div className="h-6" />
          </motion.div>
        )}
      </AnimatePresence>, document.body)}
    </Page>
  )
}
