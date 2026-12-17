import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Button, Card, Chip, Empty, Field, Icon, IconButton, Page, Pill, ScrollRow, Sheet, inputCls, spring, useConfirm, useToast } from '../components/ui.jsx'
import { MapPicker, PickOnMapButton } from '../components/MapPicker.jsx'
import { fmtDate, isStaff, mapsUrl, timeAgo, today, useStore } from '../data/store.jsx'

/* What the bakery said when we followed up */
export const RESPONSES = [
  { kind: 'week', label: 'Next week', icon: 'clock' },
  { kind: 'two', label: 'In 2 weeks', icon: 'clock' },
  { kind: 'month', label: 'A month or more', icon: 'clock' },
  { kind: 'date', label: 'Pick a date', icon: 'calendar' },
  { kind: 'ready', label: 'Ready to join', icon: 'check' },
  { kind: 'lost', label: 'Not interested', icon: 'x' },
]
const STATUS = {
  new: { label: 'New', tone: 'lavender' },
  waiting: { label: 'Follow up', tone: 'lavender' },
  ready: { label: 'Ready', tone: 'lime' },
  approved: { label: 'Approved', tone: 'lime' },
  lost: { label: 'Not interested', tone: 'muted' },
}
const days = (iso) => Math.round((new Date(iso + 'T00:00') - new Date(today() + 'T00:00')) / 864e5)
const when = (iso) => {
  const n = days(iso)
  if (n < 0) return { text: `Overdue · ${-n} day${n === -1 ? '' : 's'}`, tone: 'text-neg' }
  if (n === 0) return { text: 'Follow up today', tone: 'text-[#c8432b]' }
  if (n === 1) return { text: 'Tomorrow', tone: 'text-fg' }
  return { text: `${fmtDate(iso)} · in ${n} days`, tone: 'text-muted' }
}
const blank = { name: '', owner: '', phone: '', area: '', address: '', note: '' }

/* Response picker shared by "add lead" and "log follow-up" */
function ResponsePicker({ value, onChange, allowEmpty }) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {RESPONSES.map((r) => {
          const on = value.kind === r.kind
          const danger = r.kind === 'lost', good = r.kind === 'ready'
          return (
            <button key={r.kind} type="button" onClick={() => onChange(on && allowEmpty ? { kind: '' } : { ...value, kind: r.kind })}
              className={`h-12 rounded-2xl px-3 flex items-center gap-2 text-[14px] font-semibold text-left transition-colors ${
                on ? (danger ? 'bg-[#d6492f] text-white' : 'bg-primary text-on-primary') : `bg-surface ring-1 ring-line ${danger ? 'text-[#c8432b]' : good ? 'text-pos' : ''}`}`}>
              <Icon name={r.icon} size={17} stroke={2.1} />{r.label}
            </button>
          )
        })}
      </div>
      {value.kind === 'date' && (
        <Field label="Follow-up date">
          <input type="date" min={today()} className={inputCls} value={value.date || ''} onChange={(e) => onChange({ ...value, date: e.target.value })} />
        </Field>
      )}
    </div>
  )
}

export default function Leads() {
  const { leads = [], users, me, addLead, respondLead, approveLead } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const staff = isStaff(me)

  const [tab, setTab] = useState('active')
  const [add, setAdd] = useState(null)   // new-lead form
  const [openId, setOpenId] = useState(null)
  const [resp, setResp] = useState({ kind: '' })
  const [rate, setRate] = useState('40')
  const [map, setMap] = useState(false)
  const lead = leads.find((l) => l.id === openId)
  const who = (id) => users.find((u) => u.id === id)?.name || '—'

  const isDue = (l) => l.status === 'waiting' && l.followUp && days(l.followUp) <= 0
  const filters = {
    active: { label: 'Active', test: (l) => ['new', 'waiting', 'ready'].includes(l.status) },
    due: { label: 'Due', test: isDue },
    new: { label: 'New', test: (l) => l.status === 'new' },
    ready: { label: 'Ready to approve', test: (l) => l.status === 'ready' },
    approved: { label: 'Approved', test: (l) => l.status === 'approved' },
    lost: { label: 'Not interested', test: (l) => l.status === 'lost' },
  }
  const rank = (l) => (l.status === 'ready' ? 0 : isDue(l) ? 1 : l.status === 'new' ? 2 : 3)
  const list = leads.filter(filters[tab].test)
    .sort((a, b) => rank(a) - rank(b) || (a.followUp || '9').localeCompare(b.followUp || '9') || b.at - a.at)
  const count = (k) => leads.filter(filters[k].test).length

  const open = (l) => { setOpenId(l.id); setResp({ kind: '' }); setRate('40') }
  const validResp = resp.kind && (resp.kind !== 'date' || resp.date)

  const saveLead = () => {
    const { response, ...data } = add
    addLead({ ...data, name: data.name.trim(), response: response?.kind && (response.kind !== 'date' || response.date) ? response : undefined })
    toast(`${data.name.trim()} added to leads`)
    setAdd(null); setTab('active')
  }
  const saveResponse = async () => {
    if (resp.kind === 'lost' && !(await confirm({ title: 'Mark as not interested?', body: `${lead.name} will move to "Not interested". You can reopen it later.`, action: 'Mark', icon: 'x' }))) return
    respondLead(lead.id, resp)
    toast(resp.kind === 'ready' ? 'Sent for approval' : resp.kind === 'lost' ? 'Marked not interested' : 'Follow-up saved', resp.kind === 'lost' ? 'lavender' : 'lime')
    setResp({ kind: '' })
  }
  const approve = async () => {
    if (!(await confirm({ title: `Approve ${lead.name}?`, body: `They'll be added to the bakery list at ₹${rate}/pc and can start ordering.`, action: 'Approve', icon: 'check' }))) return
    const id = approveLead(lead.id, { rate: Number(rate) })
    toast(`${lead.name} added to bakeries`)
    setOpenId(null)
    nav(`/bakeries/${id}`)
  }

  return (
    <Page title="Leads" back={staff} action={<IconButton variant="lavender" label="Add lead" onClick={() => setAdd({ ...blank, response: { kind: '' } })}><Icon name="plus" size={22} stroke={2.2} /></IconButton>}>
      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 md:max-w-xl">
        {[
          ['due', 'Due', count('due'), 'bg-salmon/60'],
          ['ready', 'To approve', count('ready'), 'bg-lime/60'],
          ['active', 'Active', count('active'), 'bg-lavender/60'],
        ].map(([k, l, n, c]) => (
          <motion.button key={k} whileTap={{ scale: 0.95 }} onClick={() => setTab(k)}
            className={`rounded-[22px] py-3.5 text-center text-tile-fg ${c} ${tab === k ? 'ring-2 ring-primary ring-offset-2 ring-offset-bg' : ''}`}>
            <p className="text-[13px] font-medium opacity-80">{l}</p>
            <p className="text-[26px] font-bold leading-tight tabular-nums">{n}</p>
          </motion.button>
        ))}
      </div>

      <ScrollRow className="mt-4">
        {Object.entries(filters).map(([k, f]) => <Chip key={k} active={tab === k} onClick={() => setTab(k)}>{f.label} · {count(k)}</Chip>)}
      </ScrollRow>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start mt-4">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((l) => {
            const w = l.status === 'waiting' && l.followUp ? when(l.followUp) : null
            return (
              <motion.div key={l.id} layout initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }} transition={spring}>
                <Card onClick={() => open(l)} className="p-4">
                  <div className="flex items-start gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-lavender text-tile-fg grid place-items-center font-bold text-lg shrink-0">{l.name[0]}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold leading-tight">{l.name}</p>
                      <p className="text-[13px] text-muted mt-0.5 truncate">{[l.owner, l.area].filter(Boolean).join(' · ') || l.phone}</p>
                    </div>
                    <Pill tone={STATUS[l.status].tone} className="!text-[11px]">{STATUS[l.status].label}</Pill>
                  </div>
                  <div className="mt-3 pt-3 border-t border-line flex items-center justify-between gap-3 text-[13px]">
                    {w ? <span className={`flex items-center gap-1.5 font-semibold ${w.tone}`}><Icon name="calendar" size={15} />{w.text}</span>
                      : l.status === 'ready' ? <span className="flex items-center gap-1.5 font-semibold text-pos"><Icon name="check" size={15} />Waiting for approval</span>
                      : <span className="text-muted">{l.history.at(-1)?.text}</span>}
                    <span className="text-muted shrink-0">by {who(l.addedBy)}</span>
                  </div>
                </Card>
              </motion.div>
            )
          })}
        </AnimatePresence>
        {list.length === 0 && <Empty icon="store" title={tab === 'due' ? 'No follow-ups due' : 'No leads here'} text="Tap + to add a bakery you visited" />}
      </div>

      {/* Lead details */}
      <Sheet open={!!lead} onClose={() => setOpenId(null)} title={lead?.name || ''} footer={lead && (
        lead.status === 'approved' ? <Button className="w-full" onClick={() => nav(`/bakeries/${lead.bakeryId}`)}>Open bakery</Button>
        : resp.kind ? <Button className="w-full" disabled={!validResp} onClick={saveResponse}>Save follow-up</Button>
        : staff && lead.status !== 'lost' ? (
          <div className="flex items-center gap-3">
            <div className="relative w-28 shrink-0">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 font-semibold text-muted">₹</span>
              <input type="number" inputMode="numeric" min="1" aria-label="Price per brownie" value={rate} onChange={(e) => setRate(e.target.value)} className={`${inputCls} !h-14 pl-8 font-semibold rounded-full`} />
            </div>
            <Button className="flex-1" disabled={!(Number(rate) > 0)} onClick={approve}><Icon name="check" size={20} stroke={2.4} /> Approve & add</Button>
          </div>
        ) : null
      )}>
        {lead && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <Pill tone={STATUS[lead.status].tone}>{STATUS[lead.status].label}</Pill>
              {lead.status === 'waiting' && lead.followUp && <span className={`text-[13px] font-semibold ${when(lead.followUp).tone}`}>{when(lead.followUp).text}</span>}
            </div>

            {/* Contact */}
            <div className="rounded-[20px] bg-surface ring-1 ring-line divide-y divide-line text-[14px]">
              {[['user', 'Owner', lead.owner], ['phone', 'Phone', lead.phone], ['pin', 'Area', lead.area], ['store', 'Address', lead.address]].filter(([, , v]) => v).map(([i, k, v]) => (
                <div key={k} className="flex items-start gap-3 p-3">
                  <Icon name={i} size={17} className="text-muted mt-0.5 shrink-0" />
                  <span className="text-muted w-16 shrink-0">{k}</span>
                  <span className="font-medium flex-1 min-w-0 break-words">{v}</span>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {lead.phone && <a href={`tel:${lead.phone}`} className="h-11 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2 text-[14px]"><Icon name="phone" size={16} />Call</a>}
              <a href={mapsUrl(lead)} target="_blank" rel="noreferrer" className="h-11 rounded-full bg-surface-2 font-semibold flex items-center justify-center gap-2 text-[14px]"><Icon name="nav" size={16} />Directions</a>
            </div>
            {lead.note && <p className="text-[14px] bg-surface-2 rounded-2xl p-3">{lead.note}</p>}

            {/* Log a response */}
            {lead.status !== 'approved' && (
              lead.status === 'lost' ? (
                <Button variant="outline" className="w-full" onClick={() => { respondLead(lead.id, { kind: 'reopen' }); toast('Lead reopened') }}><Icon name="undo" size={18} /> Reopen lead</Button>
              ) : (
                <div>
                  <p className="text-sm font-medium text-muted mb-2 px-1">What did they say?</p>
                  <ResponsePicker value={resp} allowEmpty onChange={setResp} />
                  {resp.kind && (
                    <textarea rows={2} value={resp.note || ''} onChange={(e) => setResp({ ...resp, note: e.target.value })} placeholder="Add a note (optional)"
                      className={`${inputCls} !h-auto py-3 resize-none mt-3`} />
                  )}
                </div>
              )
            )}

            {/* Timeline */}
            <div>
              <p className="text-sm font-medium text-muted mb-2 px-1">History</p>
              <ol className="relative ml-2 border-l-2 border-line space-y-4 pl-5">
                {[...lead.history].reverse().map((h, i) => (
                  <li key={i} className="relative">
                    <span className={`absolute -left-[27px] top-1 w-3 h-3 rounded-full ring-4 ring-bg ${i === 0 ? 'bg-primary' : 'bg-line'}`} />
                    <p className="text-[14px] font-medium leading-snug">{h.text}</p>
                    {h.note && <p className="text-[13px] text-muted mt-0.5">“{h.note}”</p>}
                    <p className="text-[12px] text-muted mt-0.5">{who(h.by)} · {timeAgo(h.at)}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Sheet>

      {/* Add lead */}
      <Sheet open={!!add} onClose={() => setAdd(null)} title="New lead" footer={add && (
        <Button className="w-full" disabled={!add.name.trim() || !add.phone.trim()} onClick={saveLead}>Save lead</Button>
      )}>
        {add && (
          <div className="space-y-4">
            <Field label="Bakery name"><input autoFocus className={inputCls} value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} placeholder="Sweet Crumbs" autoCapitalize="words" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Owner"><input className={inputCls} value={add.owner} onChange={(e) => setAdd({ ...add, owner: e.target.value })} placeholder="Name" autoCapitalize="words" /></Field>
              <Field label="Phone"><input type="tel" inputMode="tel" className={inputCls} value={add.phone} onChange={(e) => setAdd({ ...add, phone: e.target.value })} placeholder="98765 43210" /></Field>
            </div>
            <Field label="Area"><input className={inputCls} value={add.area} onChange={(e) => setAdd({ ...add, area: e.target.value })} placeholder="Locality" autoCapitalize="words" /></Field>
            <Field label="Address"><textarea rows={2} className={`${inputCls} !h-auto py-3 resize-none`} value={add.address} onChange={(e) => setAdd({ ...add, address: e.target.value })} placeholder="Door no, street, area" /></Field>
            <PickOnMapButton picked={!!add.lat} onClick={() => setMap(true)} />
            <Field label="Notes"><textarea rows={2} className={`${inputCls} !h-auto py-3 resize-none`} value={add.note} onChange={(e) => setAdd({ ...add, note: e.target.value })} placeholder="Shop size, what they sell, best time to visit…" /></Field>
            <div>
              <p className="text-sm font-medium text-muted mb-2 px-1">What did they say? <span className="font-normal">(optional)</span></p>
              <ResponsePicker value={add.response} allowEmpty onChange={(r) => setAdd({ ...add, response: r })} />
            </div>
          </div>
        )}
      </Sheet>
      <MapPicker open={map} onClose={() => setMap(false)} start={add?.lat ? { lat: add.lat, lng: add.lng } : null}
        onPick={(p) => setAdd((x) => x && ({ ...x, address: p.address, area: x.area || p.area, lat: p.lat, lng: p.lng }))} />
    </Page>
  )
}
