import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Card, Hero, Icon, IconButton, Page, Section, Segmented, StoreIcon, itemVariants, listVariants, spring } from '../components/ui.jsx'
import { dAmt, inr, isoLocal, timeAgo, today, useStore } from '../data/store.jsx'

/* Bars for the selected period: 7 days of this week, or the weeks of this month */
function useBars(deliveries, period) {
  return useMemo(() => {
    const t = new Date()
    if (period === 'week') {
      const mon = new Date(t); mon.setDate(t.getDate() - ((t.getDay() + 6) % 7))
      return ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((label, i) => {
        const d = new Date(mon); d.setDate(mon.getDate() + i)
        const iso = isoLocal(d)
        return { key: i, label, value: deliveries.filter((x) => x.date === iso).reduce((a, x) => a + x.qty, 0), today: iso === isoLocal(t) }
      })
    }
    const y = t.getFullYear(), m = t.getMonth()
    const days = new Date(y, m + 1, 0).getDate()
    return Array.from({ length: Math.ceil(days / 7) }, (_, w) => {
      const from = isoLocal(new Date(y, m, w * 7 + 1))
      const to = isoLocal(new Date(y, m, Math.min(days, w * 7 + 7)))
      const now = isoLocal(t)
      return { key: w, label: `W${w + 1}`, value: deliveries.filter((x) => x.date >= from && x.date <= to).reduce((a, x) => a + x.qty, 0), today: now >= from && now <= to }
    })
  }, [deliveries, period])
}

const pipeline = [
  { k: ['placed'], label: 'New', icon: 'bell', card: 'bg-salmon/35', dot: 'bg-salmon', border: 'border-[#e9a48f]' },
  { k: ['accepted', 'preparing'], label: 'Baking', icon: 'chef', card: 'bg-lavender/35', dot: 'bg-lavender', border: 'border-[#ddb48a]' },
  { k: ['ready'], label: 'Ready', icon: 'box', card: 'bg-lime/35', dot: 'bg-lime', border: 'border-[#a9cc90]' },
  { k: ['out'], label: 'On road', icon: 'truck', card: 'bg-[#d6e4f0]/35', dot: 'bg-[#d6e4f0]', border: 'border-[#9dbcd8]' },
]

export default function Dashboard() {
  const { stats, bakeries, deliveries, payments, leads = [] } = useStore()
  const t0 = today()
  const leadsReady = leads.filter((l) => l.status === 'ready').length
  const leadsDue = leads.filter((l) => l.status === 'waiting' && l.followUp && l.followUp <= t0).length
  const leadsActive = leads.filter((l) => ['new', 'waiting', 'ready'].includes(l.status)).length
  const leadsAct = leadsReady + leadsDue
  const nav = useNavigate()
  const [period, setPeriod] = useState('week')
  const p = stats[period]
  const bars = useBars(deliveries, period)
  const max = Math.max(1, ...bars.map((b) => b.value))
  const bakery = (id) => bakeries.find((b) => b.id === id)
  const dueCount = Object.values(stats.perBakery).filter((x) => x.balance > 0).length
  const awaiting = stats.unverified.reduce((a, x) => a + x.amount, 0)

  const activity = [
    ...deliveries.map((d) => ({ ...d, kind: 'delivery' })),
    ...payments.filter((x) => x.status === 'verified').map((x) => ({ ...x, kind: 'payment' })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6)

  return (
    <Page greet action={<IconButton label="New entry" onClick={() => nav('/add')}><Icon name="plus" size={22} stroke={2} /></IconButton>}>
      <div className="lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-6 lg:items-start">
        <div>
          <Hero
            label="Outstanding to collect"
            value={stats.totalBalance}
            format={inr}
            sub={`${dueCount} bakeries · ${inr(awaiting)} awaiting verification`}
            stats={[
              { label: `Pcs this ${period}`, value: p.qty },
              { label: 'Received', value: p.received, format: inr, onClick: () => nav('/payments') },
              { label: 'To verify', value: stats.unverified.length, onClick: () => nav('/payments') },
            ]}
          />

          {/* Live pipeline */}
          <motion.div variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-4 gap-2.5 mt-5">
            {pipeline.map((x) => (
              <motion.button key={x.label} variants={itemVariants} whileTap={{ scale: 0.95 }} onClick={() => nav('/orders')}
                className={`${x.card} rounded-[20px] border-[1.5px] ${x.border} py-3 flex flex-col items-center gap-1.5`}>
                <span className={`w-9 h-9 rounded-full grid place-items-center text-tile-fg ${x.dot}`}><Icon name={x.icon} size={17} stroke={2} /></span>
                <span className="text-[20px] font-bold leading-none">{x.k.reduce((a, k) => a + stats.counts[k], 0)}</span>
                <span className="text-[11px] text-muted font-medium">{x.label}</span>
              </motion.button>
            ))}
          </motion.div>

          {stats.lowStock.length > 0 && (
            <motion.button whileTap={{ scale: 0.98 }} onClick={() => nav('/stock')}
              className="mt-3 w-full text-left p-3.5 flex items-center gap-3 rounded-[20px] bg-surface border-[1.5px] border-[#e0553a]/70 shadow-card">
              <span className="w-10 h-10 rounded-full bg-[#e0553a]/15 text-[#c8432b] grid place-items-center shrink-0"><Icon name="alert" size={19} stroke={2} /></span>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[15px] flex items-center gap-2">
                  {stats.lowStock.length} items running low
                  <span className="text-[10px] font-bold uppercase tracking-wide text-[#c8432b] bg-[#e0553a]/12 px-1.5 py-0.5 rounded-md">Important</span>
                </p>
                <p className="text-[13px] text-muted truncate">{stats.lowStock.map((i) => i.name).join(', ')}</p>
              </div>
              <Icon name="chevron" size={18} className="text-muted" />
            </motion.button>
          )}

          {/* New bakery leads */}
          <motion.button whileTap={{ scale: 0.98 }} onClick={() => nav('/leads')}
            className="mt-3 w-full text-left rounded-[22px] p-4 bg-gradient-to-br from-lime to-[#c9e0b4] text-tile-fg shadow-card relative overflow-hidden">
            <span className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-white/25" />
            <span className="absolute right-8 -bottom-8 w-16 h-16 rounded-full bg-white/20" />
            <div className="relative flex items-center gap-3">
              <span className="w-11 h-11 rounded-2xl bg-white/70 grid place-items-center shrink-0"><Icon name="store" size={21} /></span>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-[16px] leading-tight flex items-center gap-2">
                  New bakery leads
                  {leadsAct > 0 && <span className="text-[11px] font-bold bg-[#d6492f] text-white rounded-full px-2 py-0.5">{leadsAct} to act</span>}
                </p>
                <p className="text-[13px] opacity-75 mt-0.5">{leadsReady} ready to approve · {leadsDue} follow-ups due · {leadsActive} active</p>
              </div>
              <span className="w-9 h-9 rounded-full bg-white grid place-items-center shrink-0"><Icon name="arrowRight" size={16} /></span>
            </div>
          </motion.button>

          {/* Trend */}
          <Card className="mt-4 p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[13px] text-muted font-medium">Sales this {period}</p>
                <p className="text-[24px] font-bold tracking-tight">{inr(p.sales)}</p>
              </div>
              <Segmented id="period" className="w-40" value={period} onChange={setPeriod} options={[{ value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]} />
            </div>
            <div className="flex items-end justify-between gap-2 h-32 mt-4">
              {bars.map((b, i) => (
                <div key={period + b.key} className="flex-1 flex flex-col items-center justify-end h-full gap-1">
                  {b.today && <span className="text-[11px] font-bold">{b.value}</span>}
                  <motion.div
                    title={`${b.value} pcs`}
                    className={`w-full max-w-[28px] rounded-full ${b.today ? 'bg-primary' : 'bg-surface-2'}`}
                    initial={{ height: 6 }}
                    animate={{ height: `${Math.max(7, (b.value / max) * 82)}%` }}
                    transition={{ ...spring, delay: i * 0.04 }}
                  />
                </div>
              ))}
            </div>
            <div className="flex justify-between gap-2 mt-2">
              {bars.map((b) => <span key={b.key} className={`flex-1 text-center text-xs ${b.today ? 'text-fg font-bold' : 'text-muted'}`}>{b.label}</span>)}
            </div>
          </Card>
        </div>

        {/* Recent activity */}
        <Section title="Recent activity" className="lg:mt-0" action={<Link to="/bakeries" className="text-[13px] font-semibold text-accent flex items-center gap-1">See all <Icon name="arrowRight" size={15} /></Link>}>
          <Card className="p-1.5">
            <motion.ul variants={listVariants} initial="hidden" animate="show">
              {activity.map((a) => {
                const b = bakery(a.bakeryId)
                return (
                  <motion.li key={a.id} variants={itemVariants}>
                    <Link to={`/bakeries/${a.bakeryId}`} className="flex items-center gap-3 p-2.5 rounded-2xl active:bg-surface-2 transition-colors">
                      <StoreIcon size={44} src={b?.photo} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-[15px] truncate">{b?.name}</p>
                        <p className="text-[13px] text-muted">{a.kind === 'delivery' ? `${a.qty} pcs delivered` : `Payment · ${a.method}`}{a.at ? ` · ${timeAgo(a.at)}` : ''}</p>
                      </div>
                      <span className={`font-bold tabular-nums text-[15px] ${a.kind === 'payment' ? 'text-pos' : ''}`}>{a.kind === 'payment' ? '+' : ''}{inr(a.kind === 'payment' ? a.amount : dAmt(a))}</span>
                    </Link>
                  </motion.li>
                )
              })}
            </motion.ul>
          </Card>
        </Section>
      </div>
    </Page>
  )
}
