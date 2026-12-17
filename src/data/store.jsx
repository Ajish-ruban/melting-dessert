import { createContext, useContext, useMemo, useState } from 'react'
import * as mock from './mock'

/*
  Static frontend store. State lives in memory only (no localStorage /
  sessionStorage), so every reload starts from the mock data. Swap `tx` for a
  real backend later.
*/
const StoreContext = createContext(null)
export const uid = (p) => p + Math.random().toString(36).slice(2, 9)

export const isoLocal = (t) =>
  `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
export const today = () => isoLocal(new Date())
export const dayOffset = (n) => { const t = new Date(); t.setDate(t.getDate() + n); return isoLocal(t) }

export const inr = (n) =>
  '₹' + Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })

export const fmtDate = (iso) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export const timeAgo = (ts) => {
  const m = Math.round((Date.now() - ts) / 60000)
  if (m < 1) return 'just now'
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  return h < 24 ? `${h}h ago` : `${Math.round(h / 24)}d ago`
}
export const clock = (ts) => new Date(ts).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })

/* ───────── Domain constants ───────── */
export const ROLES = {
  superadmin: { label: 'Super Admin', tone: 'salmon', icon: 'shield' },
  admin: { label: 'Admin', tone: 'lavender', icon: 'user' },
  chef: { label: 'Chef', tone: 'lime', icon: 'chef' },
  delivery: { label: 'Delivery Partner', tone: 'lavender', icon: 'truck' },
  user: { label: 'Bakery Owner', tone: 'lime', icon: 'store' },
}
export const STAFF = ['superadmin', 'admin']
export const isStaff = (u) => !!u && STAFF.includes(u.role)

export const STATUS = {
  placed: { label: 'New', tone: 'salmon' },
  accepted: { label: 'Accepted', tone: 'lavender' },
  preparing: { label: 'In kitchen', tone: 'lavender' },
  ready: { label: 'Ready', tone: 'lime' },
  out: { label: 'On the way', tone: 'lime' },
  delivered: { label: 'Delivered', tone: 'muted' },
  cancelled: { label: 'Cancelled', tone: 'muted' },
}
export const FLOW = ['placed', 'accepted', 'preparing', 'ready', 'out', 'delivered']
export const STEP_LABEL = {
  placed: 'Order placed', accepted: 'Accepted by admin', preparing: 'Chef is baking',
  ready: 'Packed · handed to delivery', out: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled',
}
export const PAY_MODES = {
  now: { label: 'Pay on delivery', short: 'Paid now' },
  later: { label: 'Pay later', short: 'Pay later' },
  next: { label: 'With next order', short: 'Next order' },
}
export const EXPENSE_CATS = ['Ingredients', 'Packaging', 'Fuel', 'Gas', 'Salary', 'Rent', 'Other']

export const orderTotal = (o) => o.items.reduce((a, i) => a + i.qty * i.price, 0)
export const orderQty = (o) => o.items.reduce((a, i) => a + i.qty, 0)
export const dAmt = (d) => d.amount ?? d.qty * d.rate
export const isActive = (o) => !['delivered', 'cancelled'].includes(o.status)
export const mapsUrl = (b) => `https://www.google.com/maps/search/?api=1&query=${b.lat ? `${b.lat},${b.lng}` : encodeURIComponent(b.address || `${b.name} ${b.area}`)}`

function startOfWeek() {
  const t = new Date()
  t.setDate(t.getDate() - ((t.getDay() + 6) % 7)) // Monday = 0
  return isoLocal(t)
}
function startOfMonth() {
  const t = new Date()
  return isoLocal(new Date(t.getFullYear(), t.getMonth(), 1))
}

export function StoreProvider({ children }) {
  // In-memory only: nothing is written to the browser. A reload starts fresh.
  const [db, setDb] = useState(mock.initial)
  const [meId, setMeId] = useState('')

  const me = db.users.find((u) => u.id === meId) || null
  const tx = (fn) => setDb((prev) => { const d = structuredClone(prev); fn(d); return d })

  /* notification helpers (run inside tx) */
  const notify = (d, n) => {
    d.notifications.unshift({ id: uid('n'), at: Date.now(), roles: [], users: [], readBy: [], from: me?.id, ...n })
    d.notifications = d.notifications.slice(0, 150)
  }
  const ownersOf = (d, bakeryId) => d.users.filter((u) => u.role === 'user' && u.bakeryId === bakeryId).map((u) => u.id)
  const nameOf = (d, id) => d.users.find((u) => u.id === id)?.name || 'Someone'
  const step = (o, s) => { o.status = s; o.history.push({ s, at: Date.now(), by: me?.id }) }

  const actions = {
    login: (id) => setMeId(id),
    logout: () => setMeId(''),
    resetDemo: () => setDb(mock.initial()),

    /* Bakeries */
    addBakery: (b) => tx((d) => { d.bakeries.push({ ...b, id: uid('b') }) }),
    updateBakery: (id, b) => tx((d) => { d.bakeries = d.bakeries.map((x) => (x.id === id ? { ...x, ...b } : x)) }),

    /* Leads: prospective bakeries, followed up until they join (or say no). */
    addLead: ({ response, ...l }) => {
      const id = uid('l')
      tx((d) => {
        d.leads = d.leads || []
        d.leads.unshift({ ...l, id, status: 'new', addedBy: me?.id, at: Date.now(), history: [{ at: Date.now(), by: me?.id, text: 'Lead added' }] })
        notify(d, { roles: STAFF, title: `New lead · ${l.name}`, body: `${[l.area, l.owner].filter(Boolean).join(' · ')} — added by ${nameOf(d, me?.id)}`, link: '/leads' })
      })
      if (response) actions.respondLead(id, response)
      return id
    },
    updateLead: (id, patch) => tx((d) => { const l = d.leads.find((x) => x.id === id); if (l) Object.assign(l, patch) }),
    // kind: week | two | month | date | ready | lost | reopen
    respondLead: (id, { kind, date, note = '' }) => tx((d) => {
      const l = d.leads.find((x) => x.id === id)
      if (!l) return
      const plus = { week: 7, two: 14, month: 30 }[kind]
      const followUp = plus ? dayOffset(plus) : kind === 'date' ? date : undefined
      const text = {
        week: 'Asked to call back next week', two: 'Asked to call back in 2 weeks', month: 'Interested later (a month or more)',
        date: `Call back on ${fmtDate(date || today())}`, ready: 'Ready to join — waiting for approval', lost: 'Not interested', reopen: 'Reopened',
      }[kind]
      l.status = followUp ? 'waiting' : kind === 'ready' ? 'ready' : kind === 'lost' ? 'lost' : 'new'
      l.followUp = followUp
      l.history.push({ at: Date.now(), by: me?.id, text, note: note.trim() || undefined })
      if (kind === 'ready') notify(d, { roles: STAFF, title: `Ready to approve · ${l.name}`, body: `${nameOf(d, me?.id)} says they're ready to start`, link: '/leads' })
    }),
    // Staff: turn a lead into a real bakery on the main list.
    approveLead: (id, { rate }) => {
      const bakeryId = uid('b')
      tx((d) => {
        const l = d.leads.find((x) => x.id === id)
        if (!l) return
        d.bakeries.push({ id: bakeryId, name: l.name, owner: l.owner, phone: l.phone, area: l.area, address: l.address, lat: l.lat, lng: l.lng, rate, photo: l.photo || '' })
        Object.assign(l, { status: 'approved', bakeryId, followUp: undefined })
        l.history.push({ at: Date.now(), by: me?.id, text: `Approved · added to bakeries at ${inr(rate)}/pc` })
        if (l.addedBy && l.addedBy !== me?.id) notify(d, { users: [l.addedBy], title: `Lead approved · ${l.name}`, body: 'Now on the bakery list — great work!', link: `/bakeries/${bakeryId}` })
      })
      return bakeryId
    },

    /* Manual ledger entries (admin) */
    addDelivery: (x) => tx((d) => { d.deliveries.unshift({ ...x, id: uid('d') }) }),
    addPayment: (x) => tx((d) => {
      d.payments.unshift({ ...x, id: uid('p'), status: 'verified', by: me?.id, verifiedBy: me?.id, at: Date.now() })
      notify(d, { users: ownersOf(d, x.bakeryId), title: 'Payment received', body: `${inr(x.amount)} (${x.method}) recorded — thank you!`, link: '/account' })
    }),

    /* Orders */
    placeOrder: ({ bakeryId, items, dueDate, note = '', payMode = 'now', payDue }) => {
      const id = uid('o')
      tx((d) => {
        const b = d.bakeries.find((x) => x.id === bakeryId)
        const o = {
          id, bakeryId, items, dueDate, note, status: 'placed', createdBy: me?.id,
          history: [{ s: 'placed', at: Date.now(), by: me?.id }],
          payment: { mode: payMode, dueDate: payMode === 'later' ? payDue : undefined },
        }
        d.orders.unshift(o)
        notify(d, { roles: [...STAFF, 'chef'], title: `New order · ${b?.name}`, body: `${orderQty(o)} pcs · ${inr(orderTotal(o))} · ${PAY_MODES[payMode].label}`, orderId: id })
        if (me?.role !== 'user') notify(d, { users: ownersOf(d, bakeryId), title: 'Order placed for you', body: `${orderQty(o)} pcs due ${fmtDate(dueDate)}`, orderId: id })
      })
      return id
    },
    addOrder: ({ bakeryId, qty, dueDate, note }) => {
      const p = db.products[0]
      const b = db.bakeries.find((x) => x.id === bakeryId)
      return actions.placeOrder({ bakeryId, dueDate, note, items: [{ productId: p.id, name: p.name, price: b?.rate || p.price, qty }] })
    },

    /* Move an order along the flow and tell the right people. */
    advance: (orderId, s, extra = {}) => tx((d) => {
      const o = d.orders.find((x) => x.id === orderId)
      if (!o) return
      const b = d.bakeries.find((x) => x.id === o.bakeryId)
      const owners = ownersOf(d, o.bakeryId)
      const sum = `${b?.name} · ${orderQty(o)} pcs`
      Object.assign(o, extra)
      if (s === 'ready' && o.status === 'ready') {
        // reassigned to a different partner
        o.history.push({ s: 'ready', at: Date.now(), by: me?.id, note: `Reassigned to ${nameOf(d, o.deliveryId)}` })
      } else step(o, s)

      if (s === 'accepted') {
        notify(d, { roles: ['chef'], title: `Order accepted · ${b?.name}`, body: `${orderQty(o)} pcs — start baking`, orderId })
        notify(d, { users: owners, title: 'Order confirmed', body: `Your ${orderQty(o)} pcs order is confirmed`, orderId })
      }
      if (s === 'preparing') {
        notify(d, { users: owners, title: 'Baking now', body: 'Your brownies are in the oven', orderId })
        notify(d, { roles: STAFF, title: `In kitchen · ${b?.name}`, body: `${nameOf(d, me?.id)} started baking`, orderId })
      }
      if (s === 'ready') {
        notify(d, { users: [o.deliveryId], title: 'New delivery assigned', body: `${sum} · ${b?.area || ''}`, orderId })
        notify(d, { roles: STAFF, title: `Ready for pickup · ${b?.name}`, body: `Handed to ${nameOf(d, o.deliveryId)}`, orderId })
        notify(d, { users: owners, title: 'Packed & ready', body: `${nameOf(d, o.deliveryId)} will deliver your order`, orderId })
      }
      if (s === 'out') {
        notify(d, { users: owners, title: 'Out for delivery', body: `${nameOf(d, me?.id)} is on the way`, orderId })
        notify(d, { roles: STAFF, title: `Picked up · ${b?.name}`, body: `${nameOf(d, me?.id)} is on the way`, orderId })
      }
      if (s === 'cancelled') {
        notify(d, { users: owners, title: 'Order cancelled', body: sum, orderId })
        notify(d, { roles: ['chef'], title: `Cancelled · ${b?.name}`, body: sum, orderId })
      }
    }),

    deliver: (orderId, { proof, mode, method, amount, dueDate }) => tx((d) => {
      const o = d.orders.find((x) => x.id === orderId)
      if (!o) return
      const b = d.bakeries.find((x) => x.id === o.bakeryId)
      const total = orderTotal(o), qty = orderQty(o)
      o.proof = proof
      o.deliveredAt = Date.now()
      step(o, 'delivered')
      o.payment = { mode, dueDate: mode === 'later' ? dueDate : undefined, method: mode === 'now' ? method : undefined, collected: mode === 'now' ? amount : 0 }
      d.deliveries.unshift({ id: uid('d'), bakeryId: o.bakeryId, qty, amount: total, rate: Math.round(total / qty), date: today(), orderId })
      if (mode === 'now' && amount > 0) {
        d.payments.unshift({ id: uid('p'), bakeryId: o.bakeryId, amount, method, date: today(), status: 'unverified', by: me?.id, orderId, note: 'Collected on delivery', at: Date.now() })
      }
      const pay = mode === 'now' ? `${inr(amount)} collected (${method}) — verify` : mode === 'later' ? `Pay later · due ${fmtDate(dueDate)}` : 'Will pay with next order'
      notify(d, { roles: STAFF, title: `Delivered · ${b?.name}`, body: `${nameOf(d, me?.id)}: ${pay}`, orderId })
      notify(d, { users: ownersOf(d, o.bakeryId), title: 'Order delivered', body: mode === 'now' ? `${inr(amount)} paid by ${method}` : pay.replace(' — verify', ''), orderId })
    }),

    /* Payments: owner reports, admin verifies */
    reportPayment: ({ bakeryId, amount, method, proof, note }) => tx((d) => {
      const b = d.bakeries.find((x) => x.id === bakeryId)
      d.payments.unshift({ id: uid('p'), bakeryId, amount, method, proof, note, date: today(), status: 'unverified', by: me?.id, at: Date.now() })
      notify(d, { roles: STAFF, title: `Payment to verify · ${b?.name}`, body: `${inr(amount)} via ${method}${proof ? ' · screenshot attached' : ''}`, link: '/payments' })
    }),
    verifyPayment: (id, ok) => tx((d) => {
      const p = d.payments.find((x) => x.id === id)
      if (!p) return
      Object.assign(p, { status: ok ? 'verified' : 'rejected', verifiedBy: me?.id, verifiedAt: Date.now() })
      const msg = ok ? `${inr(p.amount)} (${p.method}) verified` : `${inr(p.amount)} (${p.method}) could not be verified`
      const to = [...new Set([...ownersOf(d, p.bakeryId), p.by].filter(Boolean))]
      notify(d, { users: to, title: ok ? 'Payment verified' : 'Payment rejected', body: msg, link: '/account' })
    }),
    // Undo a verify/reject: the payment goes back to the "to verify" queue.
    revertPayment: (id) => tx((d) => {
      const p = d.payments.find((x) => x.id === id)
      if (!p || p.status === 'unverified') return
      const was = p.status
      p.status = 'unverified'
      p.revertedBy = me?.id; p.revertedAt = Date.now()
      delete p.verifiedBy; delete p.verifiedAt
      const b = d.bakeries.find((x) => x.id === p.bakeryId)
      notify(d, { roles: STAFF, title: `Payment back to verify · ${b?.name}`, body: `${inr(p.amount)} (${p.method}) was ${was} — ${nameOf(d, me?.id)} reverted it`, link: '/payments' })
      notify(d, { users: ownersOf(d, p.bakeryId), title: 'Payment under review again', body: `${inr(p.amount)} (${p.method}) is being re-checked`, link: '/account' })
    }),

    /* Menu */
    saveProduct: (p) => tx((d) => {
      if (p.id) d.products = d.products.map((x) => (x.id === p.id ? { ...x, ...p } : x))
      else d.products.push({ ...p, id: uid('p'), tone: ['lavender', 'lime', 'salmon'][d.products.length % 3] })
    }),

    /* Stock */
    saveIngredient: (i) => tx((d) => {
      if (i.id) d.ingredients = d.ingredients.map((x) => (x.id === i.id ? { ...x, ...i } : x))
      else d.ingredients.push({ ...i, id: uid('i') })
    }),
    adjustStock: (id, delta, { reason = '', cost = 0 } = {}) => tx((d) => {
      const i = d.ingredients.find((x) => x.id === id)
      if (!i) return
      const before = i.qty
      i.qty = Math.max(0, Math.round((i.qty + delta) * 100) / 100)
      d.stockLog.unshift({ id: uid('sl'), ingredientId: id, delta, reason, by: me?.id, at: Date.now() })
      d.stockLog = d.stockLog.slice(0, 200)
      if (before >= i.min && i.qty < i.min) {
        notify(d, { roles: [...STAFF, 'chef'], title: `Low stock · ${i.name}`, body: `${i.qty} ${i.unit} left (min ${i.min})`, link: '/stock' })
      }
      if (delta > 0 && cost > 0) {
        d.expenses.unshift({ id: uid('e'), category: i.unit === 'pcs' && /box/i.test(i.name) ? 'Packaging' : 'Ingredients', amount: cost, date: today(), note: `${i.name} +${delta} ${i.unit}`, by: me?.id, receipt: '' })
      }
    }),

    /* Expenses */
    addExpense: (x) => tx((d) => { d.expenses.unshift({ ...x, id: uid('e'), by: me?.id }) }),
    deleteExpense: (id) => tx((d) => { d.expenses = d.expenses.filter((x) => x.id !== id) }),

    /* Team */
    saveUser: (u) => tx((d) => {
      if (u.id) d.users = d.users.map((x) => (x.id === u.id ? { ...x, ...u } : x))
      else d.users.push({ ...u, id: uid('u') })
    }),

    /* Notifications */
    markRead: (ids) => tx((d) => {
      d.notifications.forEach((n) => { if (ids.includes(n.id) && !n.readBy.includes(me?.id)) n.readBy.push(me?.id) })
    }),
  }

  const stats = useMemo(() => {
    const { bakeries, deliveries, payments, orders, expenses, ingredients } = db
    const verified = payments.filter((p) => p.status === 'verified')
    const perBakery = {}
    bakeries.forEach((b) => (perBakery[b.id] = { given: 0, qty: 0, paid: 0, awaiting: 0, pending: 0 }))
    deliveries.forEach((d) => {
      const p = perBakery[d.bakeryId]
      if (p) { p.given += dAmt(d); p.qty += d.qty }
    })
    verified.forEach((x) => perBakery[x.bakeryId] && (perBakery[x.bakeryId].paid += x.amount))
    payments.forEach((x) => x.status === 'unverified' && perBakery[x.bakeryId] && (perBakery[x.bakeryId].awaiting += x.amount))
    orders.forEach((o) => isActive(o) && perBakery[o.bakeryId] && perBakery[o.bakeryId].pending++)
    Object.entries(perBakery).forEach(([id, p]) => {
      p.balance = p.given - p.paid
      const owed = orders.filter((o) => o.bakeryId === id && o.status === 'delivered')
      const dues = owed.filter((o) => o.payment?.mode === 'later' && o.payment.dueDate).map((o) => o.payment.dueDate).sort()
      p.dueDate = p.balance > 0 ? dues[0] : undefined
      p.nextOrder = p.balance > 0 && owed.some((o) => o.payment?.mode === 'next')
    })

    const wk = startOfWeek(), mo = startOfMonth(), td = today()
    const sumD = (from) => deliveries.filter((d) => d.date >= from)
    const sumP = (from) => verified.filter((p) => p.date >= from).reduce((a, p) => a + p.amount, 0)
    const count = (s) => orders.filter((o) => o.status === s).length

    return {
      perBakery,
      totalBalance: Object.values(perBakery).reduce((a, p) => a + Math.max(0, p.balance), 0),
      totalGiven: deliveries.reduce((a, d) => a + dAmt(d), 0),
      totalPaid: verified.reduce((a, p) => a + p.amount, 0),
      totalQty: deliveries.reduce((a, d) => a + d.qty, 0),
      pendingOrders: orders.filter(isActive),
      counts: Object.fromEntries(Object.keys(STATUS).map((s) => [s, count(s)])),
      unverified: payments.filter((p) => p.status === 'unverified'),
      lowStock: ingredients.filter((i) => i.qty < i.min),
      monthExpenses: expenses.filter((e) => e.date >= mo).reduce((a, e) => a + e.amount, 0),
      today: { qty: sumD(td).reduce((a, d) => a + d.qty, 0), received: sumP(td) },
      week: { qty: sumD(wk).reduce((a, d) => a + d.qty, 0), sales: sumD(wk).reduce((a, d) => a + dAmt(d), 0), received: sumP(wk) },
      month: { qty: sumD(mo).reduce((a, d) => a + d.qty, 0), sales: sumD(mo).reduce((a, d) => a + dAmt(d), 0), received: sumP(mo) },
    }
  }, [db])

  // Notifications addressed to me (by role or by user id), excluding ones I triggered.
  const myNotifications = useMemo(() => {
    if (!me) return []
    return db.notifications
      .filter((n) => n.from !== me.id && (n.roles.includes(me.role) || n.users.includes(me.id)))
      .sort((a, b) => b.at - a.at)
  }, [db.notifications, me])
  const unread = myNotifications.filter((n) => !n.readBy.includes(me?.id)).length

  const value = { ...db, me, stats, myNotifications, unread, ...actions }
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export const useStore = () => useContext(StoreContext)
