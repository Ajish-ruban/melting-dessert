import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { Button, Card, Chip, Field, Icon, IconButton, Page, PhotoInput, ProductImg, Segmented, Sheet, haptic, inputCls, itemVariants, listVariants, spring, useConfirm, useToast, ScrollRow } from '../components/ui.jsx'
import { PAY_MODES, dayOffset, inr, isStaff, today, useStore } from '../data/store.jsx'

const blank = { name: '', price: '', desc: '', photo: '', active: true, cat: 'Classic' }
const CATS = [
  { v: 'All', icon: 'grid' }, { v: 'Classic', icon: 'box' }, { v: 'Nutty', icon: 'layers' },
  { v: 'Special', icon: 'chef' }, { v: 'Boxes', icon: 'store' },
]

function Qty({ value, onChange, step = 5 }) {
  return (
    <div className="flex items-center rounded-full ring-1 ring-line bg-surface h-11">
      <button type="button" onClick={() => { haptic(); onChange(Math.max(step, value - step)) }} aria-label="Less" className="w-11 h-11 grid place-items-center"><Icon name="minus" size={17} stroke={2.2} /></button>
      <span className="min-w-8 text-center font-bold tabular-nums">{value}</span>
      <button type="button" onClick={() => { haptic(); onChange(value + step) }} aria-label="More" className="w-11 h-11 grid place-items-center"><Icon name="plus" size={17} stroke={2.2} /></button>
    </div>
  )
}

export default function Menu() {
  const { products, me, bakeries, stats, saveProduct, placeOrder } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const confirm = useConfirm()
  const staff = isStaff(me)
  const shopper = me.role === 'user'
  const bakery = bakeries.find((b) => b.id === me.bakeryId)
  const due = shopper ? Math.max(0, stats.perBakery[me.bakeryId]?.balance || 0) : 0

  const [cat, setCat] = useState('All')
  const [q, setQ] = useState('')
  const [cart, setCart] = useState({})
  const [detail, setDetail] = useState(null) // { p, qty }
  const [checkout, setCheckout] = useState(false)
  const [edit, setEdit] = useState(null)

  const list = products
    .filter((p) => !shopper || p.active)
    .filter((p) => cat === 'All' || (p.cat || 'Classic') === cat)
    .filter((p) => (p.name + p.desc).toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => b.active - a.active)
  const setQty = (id, n) => setCart((c) => { const x = { ...c }; if (n > 0) x[id] = n; else delete x[id]; return x })
  const lines = Object.entries(cart).map(([id, qty]) => ({ ...products.find((p) => p.id === id), qty }))
  const count = lines.reduce((a, l) => a + l.qty, 0)
  const total = lines.reduce((a, l) => a + l.qty * l.price, 0)

  const [dueDate, setDueDate] = useState(dayOffset(1))
  const [note, setNote] = useState('')
  const [payMode, setPayMode] = useState('now')
  const [payDue, setPayDue] = useState(dayOffset(7))

  const place = () => {
    const id = placeOrder({ bakeryId: me.bakeryId, items: lines.map((l) => ({ productId: l.id, name: l.name, price: l.price, qty: l.qty })), dueDate, note, payMode, payDue })
    toast('Order placed · team notified')
    setCart({}); setCheckout(false); setNote('')
    nav(`/orders/${id}`)
  }
  const tap = (p) => {
    if (shopper) return setDetail({ p, qty: cart[p.id] || 10 })
    if (staff) return setEdit({ ...blank, ...p })
    if (me.role === 'chef') { saveProduct({ id: p.id, active: !p.active }); toast(p.active ? 'Marked sold out' : 'Back on menu') }
  }

  return (
    <Page greet={shopper} title="Menu" action={
      staff ? <IconButton variant="lavender" label="Add product" onClick={() => setEdit(blank)}><Icon name="plus" size={22} stroke={2.2} /></IconButton>
        : shopper && count > 0 && <IconButton label="Cart" onClick={() => setCheckout(true)}><span className="relative"><Icon name="cart" size={20} /><span className="absolute -top-2 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-on-primary text-[10px] font-bold grid place-items-center">{lines.length}</span></span></IconButton>
    }>
      {shopper && (
        <h2 className="text-[30px] md:text-[36px] leading-[1.1] font-extrabold tracking-tight text-balance px-1 mt-1">
          Freshly baked brownies <span className="text-accent">for {bakery?.name}.</span>
        </h2>
      )}

      {/* Search */}
      <div className={`relative ${shopper ? 'mt-5' : ''} md:max-w-xl`}>
        <Icon name="search" size={19} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input className={`${inputCls} pl-12 rounded-full !h-12`} placeholder="Search brownies…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {/* Categories */}
      <ScrollRow className="mt-4" gap="gap-3">
        {CATS.map((c) => {
          const on = cat === c.v
          return (
            <button key={c.v} data-active={on} aria-pressed={on} onClick={() => { haptic(); setCat(c.v) }} className="flex flex-col items-center gap-1.5 shrink-0">
              <span className={`w-14 h-14 rounded-[18px] grid place-items-center transition-colors ${on ? 'bg-primary text-on-primary' : 'bg-surface ring-1 ring-line text-fg'}`}><Icon name={c.icon} size={22} /></span>
              <span className={`text-[12px] ${on ? 'font-bold' : 'text-muted font-medium'}`}>{c.v}</span>
            </button>
          )
        })}
      </ScrollRow>

      {shopper && due > 0 && (
        <button onClick={() => nav('/account')} className="mt-5 w-full rounded-[22px] bg-lavender text-tile-fg p-4 flex items-center gap-3 text-left">
          <span className="w-10 h-10 rounded-full bg-white/60 grid place-items-center"><Icon name="wallet" size={19} /></span>
          <span className="flex-1"><span className="block font-bold">{inr(due)} outstanding</span><span className="block text-[13px] opacity-70">Tap to pay now</span></span>
          <span className="w-9 h-9 rounded-full bg-white grid place-items-center"><Icon name="arrowRight" size={16} /></span>
        </button>
      )}

      <div className="flex items-center justify-between mt-6 mb-3 px-1">
        <h3 className="text-[17px] font-bold">{cat === 'All' ? (shopper ? 'Popular this week' : 'All products') : cat}</h3>
        <span className="text-[13px] text-muted">{list.length} items</span>
      </div>

      <motion.div key={cat} variants={listVariants} initial="hidden" animate="show" className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {list.map((p) => {
          const inCart = cart[p.id]
          return (
            <motion.div key={p.id} variants={itemVariants} className={!p.active ? 'opacity-50' : ''}>
              <div onClick={() => tap(p)} className="cursor-pointer">
                <div className="relative">
                  <ProductImg p={p} className="w-full aspect-square rounded-[20px]" />
                  {!p.active && <span className="absolute top-2 left-2 text-[11px] font-bold bg-surface rounded-full px-2 py-1">Sold out</span>}
                  {inCart && <span className="absolute top-2 right-2 text-[11px] font-bold bg-primary text-on-primary rounded-full px-2 py-1">{inCart} in cart</span>}
                </div>
                <p className="font-semibold text-[14px] leading-tight truncate mt-2 px-0.5">{p.name}</p>
                <div className="flex items-center justify-between gap-2 mt-1.5 px-0.5">
                  <p className="text-[14px] font-bold">{inr(p.price)}<span className="text-muted font-medium text-[12px]"> /pc</span></p>
                  {shopper && (
                    <motion.button whileTap={{ scale: 0.85 }} aria-label={`Add ${p.name}`}
                      onClick={(e) => { e.stopPropagation(); haptic(); setQty(p.id, (cart[p.id] || 0) + 10); toast(`+10 ${p.name}`) }}
                      className="w-9 h-9 rounded-full bg-primary text-on-primary grid place-items-center shrink-0"><Icon name="plus" size={17} stroke={2.4} /></motion.button>
                  )}
                  {staff && <span aria-label={`Edit ${p.name}`} className="w-9 h-9 rounded-full bg-primary text-on-primary grid place-items-center shrink-0 shadow-sm"><Icon name="edit" size={16} stroke={2.2} /></span>}
                </div>
              </div>
            </motion.div>
          )
        })}
      </motion.div>
      {me.role === 'chef' && <p className="text-center text-sm text-muted mt-5">Tap a product to mark it sold out / available</p>}

      {/* Floating cart */}
      <AnimatePresence>
        {shopper && count > 0 && (
          <motion.div initial={{ y: 80, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 80, opacity: 0 }} transition={spring}
            className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+88px)] lg:bottom-6 lg:left-72 z-30 max-w-md mx-auto px-4">
            <button onClick={() => setCheckout(true)} className="w-full h-14 rounded-full bg-primary text-on-primary font-semibold flex items-center justify-between pl-2 pr-5 shadow-[0_16px_32px_-12px_rgb(58_35_24/0.7)]">
              <span className="flex items-center gap-2.5"><span className="w-10 h-10 rounded-full bg-white/15 grid place-items-center"><Icon name="cart" size={19} /></span>{count} pcs</span>
              <span>Checkout · {inr(total)}</span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product detail */}
      <Sheet open={!!detail} onClose={() => setDetail(null)} title={detail?.p.name || ''} footer={detail && (
        <Button className="w-full" onClick={() => { setQty(detail.p.id, detail.qty); toast(`${detail.qty} × ${detail.p.name} in cart`); setDetail(null) }}>
          <Icon name="cart" size={20} /> {cart[detail.p.id] ? 'Update cart' : 'Add to cart'}<span className="opacity-40 mx-1">|</span>{inr(detail.qty * detail.p.price)}
        </Button>
      )}>
        {detail && (
          <div className="space-y-5">
            <ProductImg p={detail.p} className="w-full aspect-[4/3] rounded-[24px] block" />
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[22px] font-extrabold tracking-tight">{inr(detail.p.price)}<span className="text-[14px] text-muted font-medium"> / piece</span></p>
                </div>
              <Qty value={detail.qty} onChange={(n) => setDetail({ ...detail, qty: n })} />
            </div>
            <p className="text-[14px] text-muted -mt-2">{detail.p.desc}</p>
            <div className="grid grid-cols-3 gap-2">
              {[['Category', detail.p.cat || 'Classic'], ['Shelf life', '3 days'], ['Min order', '5 pcs']].map(([k, v]) => (
                <div key={k} className="rounded-[18px] bg-surface-2 p-3 text-center"><p className="text-[11px] text-muted truncate">{k}</p><p className="font-bold text-[14px] mt-0.5 truncate">{v}</p></div>
              ))}
            </div>
          </div>
        )}
      </Sheet>

      {/* Checkout */}
      <Sheet open={checkout} onClose={() => setCheckout(false)} title="Your order" footer={
        <div className="flex items-center gap-3">
          <div className="pl-1">
            <p className="text-[12px] text-muted">{count} pcs</p>
            <p className="text-[20px] font-extrabold leading-tight">{inr(total)}</p>
          </div>
          <Button className="flex-1" onClick={place} disabled={!count}><Icon name="check" size={20} stroke={2.4} /> Place order</Button>
        </div>
      }>
        <div className="space-y-5">
          <div className="space-y-2">
            {lines.map((l) => (
              <div key={l.id} className="flex items-center gap-3 bg-surface rounded-[20px] ring-1 ring-line p-2 pr-3">
                <ProductImg p={l} className="w-14 h-14 rounded-[14px] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-[14px] truncate">{l.name}</p>
                  <p className="text-[13px] text-muted">{inr(l.price)} × {l.qty} = <span className="text-fg font-semibold">{inr(l.price * l.qty)}</span></p>
                </div>
                <button onClick={async () => { if (l.qty > 5 || await confirm({ title: 'Remove from cart?', body: `${l.name} will be removed from your order.`, action: 'Remove' })) setQty(l.id, l.qty - 5) }} aria-label="Less" className="w-8 h-8 rounded-full bg-surface-2 grid place-items-center"><Icon name={l.qty <= 5 ? 'trash' : 'minus'} size={14} stroke={2.2} /></button>
                <button onClick={() => setQty(l.id, l.qty + 5)} aria-label="More" className="w-8 h-8 rounded-full bg-primary text-on-primary grid place-items-center"><Icon name="plus" size={14} stroke={2.2} /></button>
              </div>
            ))}
          </div>
          <Field label="Deliver by">
            <div className="flex gap-2 flex-wrap">
              {[{ v: today(), l: 'Today' }, { v: dayOffset(1), l: 'Tomorrow' }, { v: dayOffset(2), l: 'In 2 days' }].map((c) => <Chip key={c.l} active={dueDate === c.v} onClick={() => setDueDate(c.v)}>{c.l}</Chip>)}
            </div>
          </Field>
          <Field label="Payment">
            <Segmented id="pm" value={payMode} onChange={setPayMode} options={Object.entries(PAY_MODES).map(([v, x]) => ({ value: v, label: v === 'now' ? 'On delivery' : x.short }))} />
          </Field>
          {payMode === 'later' && (
            <div className="flex gap-2 flex-wrap -mt-2">
              {[3, 7, 14].map((n) => <Chip key={n} active={payDue === dayOffset(n)} onClick={() => setPayDue(dayOffset(n))}>{n === 7 ? '1 week' : n === 14 ? '2 weeks' : '3 days'}</Chip>)}
            </div>
          )}
          {payMode === 'next' && <p className="text-[13px] text-muted -mt-2 px-1">Added to your dues and collected with your next order.</p>}
          <Field label="Note (optional)"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Deliver before 10am" /></Field>
        </div>
      </Sheet>

      {/* Product editor (admin) */}
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Edit product' : 'New product'}>
        {edit && (
          <div className="space-y-5">
            <PhotoInput value={edit.photo} onChange={(v) => setEdit({ ...edit, photo: v })} label="Product photo" aspect="aspect-[4/3]" />
            <Field label="Name"><input className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Walnut Brownie" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Price / piece"><input type="number" inputMode="numeric" className={inputCls} value={edit.price} onChange={(e) => setEdit({ ...edit, price: e.target.value })} placeholder="50" /></Field>
              <Field label="Category">
                <select className={inputCls} value={edit.cat} onChange={(e) => setEdit({ ...edit, cat: e.target.value })}>
                  {CATS.slice(1).map((c) => <option key={c.v}>{c.v}</option>)}
                </select>
              </Field>
            </div>
            <Field label="Description"><input className={inputCls} value={edit.desc} onChange={(e) => setEdit({ ...edit, desc: e.target.value })} placeholder="Short description" /></Field>
            <Segmented id="avail" value={edit.active ? 'on' : 'off'} onChange={(v) => setEdit({ ...edit, active: v === 'on' })} options={[{ value: 'on', label: 'Available' }, { value: 'off', label: 'Sold out' }]} />
            <Button className="w-full" disabled={!edit.name.trim() || !(Number(edit.price) > 0)} onClick={() => { saveProduct({ ...edit, name: edit.name.trim(), price: Number(edit.price) }); toast(edit.id ? 'Product updated' : 'Product added'); setEdit(null) }}>
              {edit.id ? 'Save changes' : 'Add product'}
            </Button>
          </div>
        )}
      </Sheet>
    </Page>
  )
}
