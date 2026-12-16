import { useState } from 'react'
import { motion } from 'framer-motion'
import { Button, Card, Chip, Field, Icon, IconButton, Page, Section, Segmented, Sheet, inputCls, itemVariants, listVariants, useToast } from '../components/ui.jsx'
import { inr, isStaff, timeAgo, useStore } from '../data/store.jsx'

export default function Stock() {
  const { ingredients, stockLog, users, me, adjustStock, saveIngredient } = useStore()
  const toast = useToast()
  const [filter, setFilter] = useState('all')
  const [adj, setAdj] = useState(null) // { item, mode, qty, cost, reason }
  const [edit, setEdit] = useState(null)
  const list = ingredients.filter((i) => filter === 'all' || i.qty < i.min).sort((a, b) => a.qty / a.min - b.qty / b.min)
  const low = ingredients.filter((i) => i.qty < i.min).length
  const name = (id) => ingredients.find((i) => i.id === id)

  const open = (item, mode) => setAdj({ item, mode, qty: '', cost: '', reason: mode === 'use' ? 'Batch' : 'Restock' })
  const apply = () => {
    const q = Number(adj.qty)
    adjustStock(adj.item.id, adj.mode === 'use' ? -q : q, { reason: adj.reason, cost: Number(adj.cost) || 0 })
    toast(adj.mode === 'use' ? `Used ${q} ${adj.item.unit} ${adj.item.name}` : `Added ${q} ${adj.item.unit}${Number(adj.cost) ? ' · expense logged' : ''}`)
    setAdj(null)
  }

  return (
    <Page title="Stock" back={isStaff(me)} action={isStaff(me) && <IconButton variant="lavender" label="Add item" onClick={() => setEdit({ name: '', unit: 'kg', qty: '', min: '', cost: '' })}><Icon name="plus" size={22} stroke={2.2} /></IconButton>}>
      <Segmented className="md:max-w-sm" id="stk" value={filter} onChange={setFilter} options={[{ value: 'all', label: `All · ${ingredients.length}` }, { value: 'low', label: `Low · ${low}` }]} />

      <motion.div key={filter} variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-1 gap-3 md:grid-cols-2 [&>*]:min-w-0 xl:grid-cols-3 items-start mt-4">
        {list.map((i) => {
          const isLow = i.qty < i.min
          const pct = Math.min(100, (i.qty / (i.min * 2)) * 100)
          return (
            <motion.div key={i.id} variants={itemVariants}>
              <Card className="p-4">
                <div className="flex items-center justify-between gap-3">
                  <button className="text-left min-w-0" onClick={() => isStaff(me) && setEdit({ ...i })}>
                    <p className="font-semibold truncate">{i.name}</p>
                    <p className="text-sm text-muted">Min {i.min} {i.unit}{i.cost ? ` · ${inr(i.cost)}/${i.unit}` : ''}</p>
                  </button>
                  <p className={`text-2xl font-bold tabular-nums whitespace-nowrap ${isLow ? 'text-neg' : ''}`}>{i.qty} <span className="text-sm font-medium text-muted">{i.unit}</span></p>
                </div>
                <div className="h-2 rounded-full bg-surface-2 mt-3 overflow-hidden">
                  <motion.div className={`h-full rounded-full ${isLow ? 'bg-salmon' : 'bg-lime'}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7 }} />
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => open(i, 'use')} className="h-10 flex-1 rounded-full bg-surface-2 font-semibold text-sm flex items-center justify-center gap-1.5"><Icon name="minus" size={16} stroke={2.4} />Use</button>
                  <button onClick={() => open(i, 'add')} className="h-10 flex-1 rounded-full bg-lavender text-tile-fg font-semibold text-sm flex items-center justify-center gap-1.5"><Icon name="plus" size={16} stroke={2.4} />Restock</button>
                </div>
              </Card>
            </motion.div>
          )
        })}
      </motion.div>

      <Section title="Recent movement">
        <Card className="p-1.5">
          {stockLog.slice(0, 10).map((l) => (
            <div key={l.id} className="flex items-center gap-3 p-3">
              <span className={`w-9 h-9 rounded-full grid place-items-center ${l.delta > 0 ? 'bg-lime' : 'bg-surface-2'} ${l.delta > 0 ? 'text-tile-fg' : ''}`}><Icon name={l.delta > 0 ? 'plus' : 'minus'} size={16} stroke={2.4} /></span>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{name(l.ingredientId)?.name}</p>
                <p className="text-sm text-muted truncate">{l.reason} · {users.find((u) => u.id === l.by)?.name} · {timeAgo(l.at)}</p>
              </div>
              <span className="font-semibold tabular-nums">{l.delta > 0 ? '+' : ''}{l.delta} {name(l.ingredientId)?.unit}</span>
            </div>
          ))}
        </Card>
      </Section>

      <Sheet open={!!adj} onClose={() => setAdj(null)} title={adj ? `${adj.mode === 'use' ? 'Use' : 'Restock'} · ${adj.item.name}` : ''}>
        {adj && (
          <div className="space-y-5">
            <Field label={`Quantity (${adj.item.unit}) · now ${adj.item.qty}`}>
              <input autoFocus type="number" inputMode="decimal" className={`${inputCls} text-2xl font-bold`} value={adj.qty} onChange={(e) => setAdj({ ...adj, qty: e.target.value })} placeholder="0" />
            </Field>
            <div className="flex gap-2 -mt-2">
              {(adj.item.unit === 'pcs' ? [10, 30, 50, 100] : [0.5, 1, 2, 5]).map((q) => <Chip key={q} active={Number(adj.qty) === q} onClick={() => setAdj({ ...adj, qty: String(q), cost: adj.mode === 'add' && adj.item.cost ? String(q * adj.item.cost) : adj.cost })}>{q}</Chip>)}
            </div>
            {adj.mode === 'add' && (
              <Field label="Total cost (adds to expenses)" hint="Leave empty if already recorded">
                <input type="number" inputMode="numeric" className={inputCls} value={adj.cost} onChange={(e) => setAdj({ ...adj, cost: e.target.value })} placeholder="₹" />
              </Field>
            )}
            <Field label="Reason"><input className={inputCls} value={adj.reason} onChange={(e) => setAdj({ ...adj, reason: e.target.value })} /></Field>
            <Button className="w-full" variant={adj.mode === 'use' ? 'lavender' : 'lime'} disabled={!(Number(adj.qty) > 0)} onClick={apply}>Save</Button>
          </div>
        )}
      </Sheet>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit item' : 'New stock item'}>
        {edit && (
          <div className="space-y-5">
            <Field label="Name"><input className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="e.g. Cocoa powder" /></Field>
            <Field label="Unit"><Segmented id="unit" value={edit.unit} onChange={(v) => setEdit({ ...edit, unit: v })} options={['kg', 'L', 'pcs', 'roll'].map((v) => ({ value: v, label: v }))} /></Field>
            <div className="grid grid-cols-3 gap-3">
              {!edit.id && <Field label="In stock"><input type="number" className={inputCls} value={edit.qty} onChange={(e) => setEdit({ ...edit, qty: e.target.value })} /></Field>}
              <Field label="Alert below"><input type="number" className={inputCls} value={edit.min} onChange={(e) => setEdit({ ...edit, min: e.target.value })} /></Field>
              <Field label="₹ / unit"><input type="number" className={inputCls} value={edit.cost} onChange={(e) => setEdit({ ...edit, cost: e.target.value })} /></Field>
            </div>
            <Button className="w-full" disabled={!edit.name.trim()} onClick={() => {
              saveIngredient({ ...edit, name: edit.name.trim(), qty: Number(edit.qty) || 0, min: Number(edit.min) || 0, cost: Number(edit.cost) || 0 })
              toast('Saved'); setEdit(null)
            }}>Save</Button>
          </div>
        )}
      </Sheet>
    </Page>
  )
}
